import { DocxMammothConverter } from './docx-mammoth-converter.js';
import { DocxPackageReader } from './docx-package-reader.js';
import { DocxSemanticMapper, type DocxSemanticBlock } from './docx-semantic-mapper.js';
import { DocxStructureExtractor } from './docx-structure-extractor.js';
import { DocumentParserError } from './errors.js';
import type {
  DocumentParser,
  ExtractedTextBlock,
  ParsedDocument,
  ParserInput,
  ParserWarning,
} from './types.js';

const PARSER_VERSION = '0.1.0';

export interface DocxDocumentParserOptions {
  readonly maxArchiveBytes?: number;
  readonly maxEntries?: number;
  readonly maxUncompressedBytes?: number;
  readonly maxXmlPartBytes?: number;
  readonly maxConversionBytes?: number;
}

function countTables(blocks: readonly DocxSemanticBlock[]): number {
  return blocks.reduce((total, block) => {
    if (block.type !== 'table') return total;
    const nestedTables = block.rows.reduce((rowTotal, row) => rowTotal + row.cells.reduce((cellTotal, cell) => cellTotal + countTables(cell.blocks), 0), 0);
    return total + 1 + nestedTables;
  }, 0);
}

function flattenSemanticBlocks(
  blocks: readonly DocxSemanticBlock[],
  output: ExtractedTextBlock[],
  containerPath?: string,
): void {
  for (const block of blocks) {
    if (block.type === 'paragraph') {
      if (!block.text.trim()) continue;
      output.push({
        id: block.id,
        text: block.text,
        // DOCX has no stable physical page coordinates in this extraction layer.
        // The shared contract currently requires a page bucket, so 1 means the
        // single logical document container, not a claim about Word pagination.
        pageNumber: 1,
        readingOrder: output.length,
        kind: block.semanticKind,
        source: {
          part: block.sourcePart,
          element: block.sourceElement,
          ...(containerPath ? { containerPath } : {}),
          ...(block.hyperlinks.length
            ? {
                hyperlinks: block.hyperlinks.map((link) => ({
                  text: link.text,
                  ...(link.target ? { target: link.target } : {}),
                  ...(link.targetMode ? { targetMode: link.targetMode } : {}),
                })),
              }
            : {}),
        },
      });
      continue;
    }

    for (const row of block.rows) {
      for (const cell of row.cells) {
        const nextContainerPath = [containerPath, block.sourceElement, row.sourceElement, cell.sourceElement]
          .filter(Boolean)
          .join('/');
        flattenSemanticBlocks(cell.blocks, output, nextContainerPath);
      }
    }
  }
}

/** Composes the validated OOXML and Mammoth stages behind the shared parser contract. */
export class DocxDocumentParser implements DocumentParser {
  readonly format = 'docx' as const;
  readonly name = 'roviq-docx';
  readonly version = PARSER_VERSION;

  private readonly packageReader: DocxPackageReader;
  private readonly structureExtractor = new DocxStructureExtractor();
  private readonly semanticMapper = new DocxSemanticMapper();
  private readonly mammothConverter: DocxMammothConverter;

  constructor(options: DocxDocumentParserOptions = {}) {
    this.packageReader = new DocxPackageReader({
      ...(options.maxArchiveBytes !== undefined ? { maxArchiveBytes: options.maxArchiveBytes } : {}),
      ...(options.maxEntries !== undefined ? { maxEntries: options.maxEntries } : {}),
      ...(options.maxUncompressedBytes !== undefined
        ? { maxUncompressedBytes: options.maxUncompressedBytes }
        : {}),
      ...(options.maxXmlPartBytes !== undefined ? { maxXmlPartBytes: options.maxXmlPartBytes } : {}),
    });
    this.mammothConverter = new DocxMammothConverter(
      options.maxConversionBytes !== undefined
        ? { maxInputBytes: options.maxConversionBytes }
        : {},
    );
  }

  async parse(input: ParserInput): Promise<ParsedDocument> {
    if (!(input.data instanceof Uint8Array) || input.data.byteLength === 0) {
      throw new DocumentParserError(
        'INVALID_PARSER_INPUT',
        'A non-empty DOCX byte array is required.',
      );
    }

    const packageData = await this.packageReader.read(input.data);
    const structure = this.structureExtractor.extract(packageData);
    const semanticBlocks = this.semanticMapper.map(structure);
    const blocks: ExtractedTextBlock[] = [];
    flattenSemanticBlocks(semanticBlocks, blocks);

    const text = blocks.map((block) => block.text).join('\n').trim();
    if (!text) {
      throw new DocumentParserError(
        'NO_EXTRACTABLE_TEXT',
        'No supported text was found in the DOCX document.',
      );
    }

    const conversion = await this.mammothConverter.convert(input.data, structure);
    const warnings: ParserWarning[] = [];

    if (conversion.reconciliation.status === 'mismatch') {
      warnings.push({
        code: 'SEMANTIC_RECONCILIATION_MISMATCH',
        message: 'Mammoth text differs from the source-backed OOXML text; OOXML remains the source of truth.',
      });
    }

    for (const message of conversion.messages) {
      warnings.push({
        code: 'MAMMOTH_CONVERSION_WARNING',
        message: message.message,
      });
    }

    return {
      format: 'docx',
      fileName: input.fileName,
      mimeType: input.mimeType,
      // One logical document bucket, not a physical Word page count.
      pageCount: 1,
      text,
      pages: [{
        pageNumber: 1,
        text,
        blocks,
      }],
      layout: {
        tables: countTables(semanticBlocks),
        headers: packageData.entryNames.filter((name) => name.startsWith('word/header') && name.endsWith('.xml')).length,
        footers: packageData.entryNames.filter((name) => name.startsWith('word/footer') && name.endsWith('.xml')).length,
      },
      parser: { name: this.name, version: this.version },
      warnings,
    };
  }
}
