import { DocumentParserError } from './errors.js';
import type { DocumentFormat, DocumentParser, ParsedDocument, ParserInput } from './types.js';

// The registry keeps format selection separate from parser implementations.
// It is deliberately configured by the application rather than using globals.
export class DocumentParserRegistry {
  private readonly parsers = new Map<DocumentFormat, DocumentParser>();

  constructor(parsers: readonly DocumentParser[]) {
    for (const parser of parsers) {
      if (this.parsers.has(parser.format)) {
        throw new DocumentParserError(
          'DUPLICATE_PARSER',
          `A parser is already registered for format "${parser.format}".`,
        );
      }

      this.parsers.set(parser.format, parser);
    }
  }

  has(format: DocumentFormat): boolean {
    return this.parsers.has(format);
  }

  get(format: DocumentFormat): DocumentParser {
    const parser = this.parsers.get(format);

    if (!parser) {
      throw new DocumentParserError(
        'PARSER_NOT_REGISTERED',
        `No parser is registered for format "${format}".`,
      );
    }

    return parser;
  }

  async parse(format: DocumentFormat, input: ParserInput): Promise<ParsedDocument> {
    const parsedDocument = await this.get(format).parse(input);

    // A mismatched result usually indicates a wiring or implementation defect.
    // Fail at the boundary so downstream analysis never receives mislabeled data.
    if (parsedDocument.format !== format) {
      throw new DocumentParserError(
        'PARSER_FORMAT_MISMATCH',
        `The parser registered for "${format}" returned "${parsedDocument.format}".`,
      );
    }

    return parsedDocument;
  }
}