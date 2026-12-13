import { DocumentParserError, DocumentParserRegistry } from '../src';
import type { DocumentParser, ParsedDocument, ParserInput } from '../src';

const input: ParserInput = {
  fileName: 'sample-resume.pdf',
  mimeType: 'application/pdf',
  data: new Uint8Array([37, 80, 68, 70]),
};

function createParsedDocument(format: 'pdf' | 'docx'): ParsedDocument {
  return {
    format,
    fileName: input.fileName,
    mimeType: input.mimeType,
    pageCount: 1,
    text: 'Sample resume',
    pages: [
      {
        pageNumber: 1,
        text: 'Sample resume',
        blocks: [
          {
            id: 'page-1-block-1',
            text: 'Sample resume',
            pageNumber: 1,
            readingOrder: 0,
            kind: 'paragraph',
          },
        ],
      },
    ],
    parser: { name: `test-${format}-parser`, version: '0.0.0-test' },
    warnings: [],
  };
}

function createParser(format: 'pdf' | 'docx'): DocumentParser {
  return {
    format,
    name: `test-${format}-parser`,
    version: '0.0.0-test',
    parse: jest.fn(async () => createParsedDocument(format)),
  };
}

describe('DocumentParserRegistry', () => {
  it('reports which formats have a registered parser', () => {
    const registry = new DocumentParserRegistry([createParser('pdf')]);

    expect(registry.has('pdf')).toBe(true);
    expect(registry.has('docx')).toBe(false);
  });

  it('returns the parser registered for a format', () => {
    const parser = createParser('pdf');
    const registry = new DocumentParserRegistry([parser]);

    expect(registry.get('pdf')).toBe(parser);
  });

  it('delegates parsing to the selected parser and returns its result', async () => {
    const parser = createParser('pdf');
    const registry = new DocumentParserRegistry([parser]);

    await expect(registry.parse('pdf', input)).resolves.toEqual(createParsedDocument('pdf'));
    expect(parser.parse).toHaveBeenCalledWith(input);
  });

  it('rejects duplicate parsers for the same format', () => {
    expect(() => new DocumentParserRegistry([createParser('pdf'), createParser('pdf')])).toThrow(
      expect.objectContaining({ code: 'DUPLICATE_PARSER' }),
    );
  });

  it('returns a typed error when no parser is registered', () => {
    const registry = new DocumentParserRegistry([]);

    expect(() => registry.get('docx')).toThrow(
      expect.objectContaining({
        code: 'PARSER_NOT_REGISTERED',
        name: 'DocumentParserError',
      }),
    );
  });

  it('rejects a parser that returns a different format than it was registered for', async () => {
    const parser = createParser('pdf');
    const mismatchedParser: DocumentParser = {
      ...parser,
      parse: jest.fn(async () => createParsedDocument('docx')),
    };
    const registry = new DocumentParserRegistry([mismatchedParser]);

    await expect(registry.parse('pdf', input)).rejects.toEqual(
      expect.objectContaining({
        code: 'PARSER_FORMAT_MISMATCH',
        name: 'DocumentParserError',
      }),
    );
  });

  it('preserves a typed error code and optional cause', () => {
    const cause = new Error('Underlying parser failure');
    const error = new DocumentParserError('PARSER_FAILURE', 'Could not parse the document.', {
      cause,
    });

    expect(error.code).toBe('PARSER_FAILURE');
    expect(error.cause).toBe(cause);
  });
});