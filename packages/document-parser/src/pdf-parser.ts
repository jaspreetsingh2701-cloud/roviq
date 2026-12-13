import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { DocumentParserError } from './errors.js';
import {
  reconstructPageText,
  TEXT_RECONSTRUCTION_STRATEGY,
} from './text-reconstruction.js';
import type {
  DocumentBoundingBox,
  DocumentParser,
  ExtractedPage,
  ExtractedTextBlock,
  ParsedDocument,
  ParserInput,
  ParserWarning,
  ReconstructedPage,
} from './types.js';

// Keep this aligned with the exact pdfjs-dist version in package.json.
const PDFJS_VERSION = '6.5.438';
const DEFAULT_MAX_FILE_BYTES = 20 * 1024 * 1024;
const DEFAULT_MAX_PAGES = 50;
const LOW_TEXT_DENSITY_CHARACTERS = 40;

export interface PdfParserOptions {
  readonly maxFileBytes?: number;
  readonly maxPages?: number;
}

// PDF.js also emits marked-content records; this narrow shape keeps those
// implementation details out of Roviq's stable parser contract.
interface PdfJsTextItem {
  readonly str: string;
  readonly transform: readonly number[];
  readonly width: number;
  readonly height: number;
  readonly hasEOL?: boolean;
}

function isPdfJsTextItem(item: unknown): item is PdfJsTextItem {
  return (
    typeof item === 'object' &&
    item !== null &&
    'str' in item &&
    typeof item.str === 'string' &&
    'transform' in item &&
    Array.isArray(item.transform) &&
    'width' in item &&
    typeof item.width === 'number' &&
    'height' in item &&
    typeof item.height === 'number'
  );
}

function hasPdfHeader(data: Uint8Array): boolean {
  // The PDF specification permits a small amount of data before the header.
  const prefix = Buffer.from(data.subarray(0, 1024)).toString('latin1');
  return prefix.includes('%PDF-');
}

function toBounds(item: PdfJsTextItem): DocumentBoundingBox | undefined {
  const [a, b, c, d, x, baseline] = item.transform;

  // PDF.js text transforms are six-number affine matrices. Do not fabricate
  // geometry when a malformed or unusual text item has incomplete coordinates.
  if (![a, b, c, d, x, baseline].every(Number.isFinite)) {
    return undefined;
  }

  return {
    x,
    y: baseline - item.height,
    width: Math.max(0, item.width),
    height: Math.max(0, item.height),
  };
}

function mapPdfError(error: unknown): DocumentParserError {
  if (error instanceof DocumentParserError) {
    return error;
  }

  const errorName = error instanceof Error ? error.name : '';

  if (errorName === 'PasswordException') {
    return new DocumentParserError(
      'ENCRYPTED_DOCUMENT',
      'This PDF is password-protected and cannot be processed.',
      { cause: error },
    );
  }

  if (
    errorName === 'InvalidPDFException' ||
    errorName === 'MissingPDFException' ||
    errorName === 'FormatError'
  ) {
    return new DocumentParserError(
      'INVALID_DOCUMENT',
      'The PDF is malformed or could not be read.',
      { cause: error },
    );
  }

  return new DocumentParserError(
    'PARSER_FAILURE',
    'PDF extraction failed unexpectedly.',
    { cause: error },
  );
}

export class PdfDocumentParser implements DocumentParser {
  readonly format = 'pdf' as const;
  readonly name = 'pdfjs-dist';
  readonly version = PDFJS_VERSION;

  private readonly maxFileBytes: number;
  private readonly maxPages: number;

  constructor(options: PdfParserOptions = {}) {
    this.maxFileBytes = options.maxFileBytes ?? DEFAULT_MAX_FILE_BYTES;
    this.maxPages = options.maxPages ?? DEFAULT_MAX_PAGES;
  }

  async parse(input: ParserInput): Promise<ParsedDocument> {
    if (!(input.data instanceof Uint8Array) || input.data.byteLength === 0) {
      throw new DocumentParserError(
        'INVALID_PARSER_INPUT',
        'A non-empty document byte array is required.',
      );
    }

    if (input.data.byteLength > this.maxFileBytes) {
      throw new DocumentParserError(
        'FILE_TOO_LARGE',
        `The PDF exceeds the configured ${this.maxFileBytes}-byte limit.`,
      );
    }

    if (!hasPdfHeader(input.data)) {
      throw new DocumentParserError(
        'UNSUPPORTED_DOCUMENT',
        'The supplied file does not contain a PDF signature.',
      );
    }

    // Copy the bytes because PDF.js may transfer ownership of its input buffer
    // to a worker. The caller retains an unchanged copy for retry/review flows.
    const loadingTask = getDocument({
      data: new Uint8Array(input.data),
      // Use the text-extraction display API only; no PDF viewer scripting layer is enabled.
      useSystemFonts: true,
      stopAtErrors: true,
    });

    try {
      const pdf = await loadingTask.promise;

      if (pdf.numPages > this.maxPages) {
        throw new DocumentParserError(
          'PAGE_LIMIT_EXCEEDED',
          `The PDF has ${pdf.numPages} pages; the configured limit is ${this.maxPages}.`,
        );
      }

      const pages: ExtractedPage[] = [];
      const warnings: ParserWarning[] = [];
      const documentText: string[] = [];
      const reconstructedPages: ReconstructedPage[] = [];

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber);

        try {
          const content = await page.getTextContent();
          const blocks: ExtractedTextBlock[] = [];
          const pageTextParts: string[] = [];

          for (const item of content.items) {
            if (!isPdfJsTextItem(item) || item.str.length === 0) {
              continue;
            }

            const bounds = toBounds(item);
            const block: ExtractedTextBlock = {
              id: `page-${pageNumber}-item-${blocks.length + 1}`,
              text: item.str,
              pageNumber,
              // This is PDF.js's observed item sequence, not a guessed reading order.
              readingOrder: blocks.length,
              kind: 'paragraph',
              ...(bounds ? { bounds } : {}),
            };

            blocks.push(block);
            pageTextParts.push(item.str + (item.hasEOL ? '\n' : ' '));
          }

          const pageText = pageTextParts.join('').trim();
          const [xMin, yMin, xMax, yMax] = page.view;
          const extractedPage: ExtractedPage = {
            pageNumber,
            width: xMax - xMin,
            height: yMax - yMin,
            text: pageText,
            blocks,
          };

          pages.push(extractedPage);
          documentText.push(pageText);

          // Keep raw PDF.js blocks untouched; reconstruction is a separate, traceable view.
          const reconstruction = reconstructPageText(
            pageNumber,
            extractedPage.width,
            blocks,
          );
          reconstructedPages.push(reconstruction.page);
          if (reconstruction.warning) {
            warnings.push(reconstruction.warning);
          }

          if (pageText.length === 0) {
            warnings.push({
              code: 'PAGE_TEXT_MISSING',
              message: 'No selectable text was found on this page.',
              pageNumber,
            });
          } else if (pageText.length < LOW_TEXT_DENSITY_CHARACTERS) {
            warnings.push({
              code: 'LOW_TEXT_DENSITY',
              message:
                'This page contains very little selectable text; it may be a sparse or image-based page.',
              pageNumber,
            });
          }
        } finally {
          // Release per-page resources as soon as the extracted evidence is copied.
          page.cleanup();
        }
      }

      const text = documentText.filter(Boolean).join('\n\n').trim();

      if (text.length === 0) {
        throw new DocumentParserError(
          'NO_EXTRACTABLE_TEXT',
          'No selectable text was found. Scanned or image-only PDFs are not supported.',
        );
      }

      return {
        format: 'pdf',
        fileName: input.fileName,
        mimeType: input.mimeType,
        pageCount: pdf.numPages,
        text,
        pages,
        reconstruction: {
          strategy: TEXT_RECONSTRUCTION_STRATEGY,
          text: reconstructedPages.map((page) => page.text).join('\n\n'),
          pages: reconstructedPages,
        },
        parser: { name: this.name, version: this.version },
        warnings,
      };
    } catch (error) {
      throw mapPdfError(error);
    } finally {
      // Destroy the loading task on success and failure to release worker resources.
      await loadingTask.destroy();
    }
  }
}