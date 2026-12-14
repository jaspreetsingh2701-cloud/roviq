import mammoth from 'mammoth';
import { DocumentParserError } from './errors.js';
import type { DocxStructure, DocxStructureBlock } from './docx-structure-extractor.js';

const DEFAULT_MAX_INPUT_BYTES = 20 * 1024 * 1024;

export interface DocxMammothMessage {
  readonly type: 'warning' | 'error';
  readonly message: string;
}

export interface DocxMammothReconciliation {
  readonly status: 'matched' | 'mismatch' | 'no-text';
  readonly ooxmlText: string;
  readonly mammothText: string;
}

export interface DocxMammothResult {
  /** Semantic HTML is data only. Callers must sanitize it before rendering. */
  readonly html: string;
  readonly messages: readonly DocxMammothMessage[];
  readonly reconciliation: DocxMammothReconciliation;
}

export interface DocxMammothConverterOptions {
  readonly maxInputBytes?: number;
}

function collectParagraphs(blocks: readonly DocxStructureBlock[]): string[] {
  const paragraphs: { order: number; text: string }[] = [];

  const visit = (items: readonly DocxStructureBlock[]) => {
    for (const block of items) {
      if (block.type === 'paragraph') {
        paragraphs.push({ order: block.readingOrder, text: block.text });
      } else {
        for (const row of block.rows) {
          for (const cell of row.cells) visit(cell.blocks);
        }
      }
    }
  };

  visit(blocks);
  return paragraphs.sort((a, b) => a.order - b.order).map(({ text }) => text);
}

function normalizeText(value: string): string {
  return value.replace(/\s+/gu, ' ').trim();
}

/**
 * Uses Mammoth as a second semantic interpretation, never as a replacement for
 * the source-preserving OOXML structure. Returned HTML is untrusted input.
 */
export class DocxMammothConverter {
  private readonly maxInputBytes: number;

  constructor(options: DocxMammothConverterOptions = {}) {
    this.maxInputBytes = options.maxInputBytes ?? DEFAULT_MAX_INPUT_BYTES;
  }

  async convert(
    data: Uint8Array,
    structure: DocxStructure,
  ): Promise<DocxMammothResult> {
    if (!(data instanceof Uint8Array) || data.byteLength === 0) {
      throw new DocumentParserError(
        'INVALID_PARSER_INPUT',
        'A non-empty DOCX byte array is required for semantic conversion.',
      );
    }

    if (data.byteLength > this.maxInputBytes) {
      throw new DocumentParserError(
        'FILE_TOO_LARGE',
        `The DOCX input exceeds the configured ${this.maxInputBytes}-byte conversion limit.`,
      );
    }

    try {
      const input = { buffer: Buffer.from(data) };
      const [htmlResult, textResult] = await Promise.all([
        mammoth.convertToHtml(input),
        mammoth.extractRawText(input),
      ]);

      const ooxmlText = normalizeText(collectParagraphs(structure.blocks).join(' '));
      const mammothText = normalizeText(textResult.value);
      const reconciliation: DocxMammothReconciliation = {
        status: !ooxmlText && !mammothText
          ? 'no-text'
          : ooxmlText === mammothText
            ? 'matched'
            : 'mismatch',
        ooxmlText,
        mammothText,
      };

      return {
        html: htmlResult.value,
        messages: [...htmlResult.messages, ...textResult.messages].map((item) => ({
          type: item.type,
          message: item.message,
        })),
        reconciliation,
      };
    } catch (error) {
      if (error instanceof DocumentParserError) throw error;
      throw new DocumentParserError(
        'PARSER_FAILURE',
        'Mammoth could not convert the DOCX document.',
        { cause: error },
      );
    }
  }
}
