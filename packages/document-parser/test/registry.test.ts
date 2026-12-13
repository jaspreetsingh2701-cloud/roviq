import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { DocumentParserError, DocumentParserRegistry } from '../src/index.js';
import type { DocumentParser, ParsedDocument, ParserInput } from '../src/index.js';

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
    parse: async () => createParsedDocument(format),
  };
}

test('reports which formats have a registered parser', () => {
  const registry = new DocumentParserRegistry([createParser('pdf')]);

  assert.equal(registry.has('pdf'), true);
  assert.equal(registry.has('docx'), false);
});

test('returns the parser registered for a format', () => {
  const parser = createParser('pdf');
  const registry = new DocumentParserRegistry([parser]);

  assert.equal(registry.get('pdf'), parser);
});

test('delegates parsing to the selected parser and returns its result', async () => {
  const parser = createParser('pdf');
  const registry = new DocumentParserRegistry([parser]);

  assert.deepEqual(await registry.parse('pdf', input), createParsedDocument('pdf'));
});

test('rejects duplicate parsers for the same format', () => {
  assert.throws(
    () => new DocumentParserRegistry([createParser('pdf'), createParser('pdf')]),
    (error: unknown) => error instanceof DocumentParserError && error.code === 'DUPLICATE_PARSER',
  );
});

test('returns a typed error when no parser is registered', () => {
  const registry = new DocumentParserRegistry([]);

  assert.throws(
    () => registry.get('docx'),
    (error: unknown) =>
      error instanceof DocumentParserError && error.code === 'PARSER_NOT_REGISTERED',
  );
});

test('rejects a parser that returns a different format than it was registered for', async () => {
  const mismatchedParser: DocumentParser = {
    ...createParser('pdf'),
    parse: async () => createParsedDocument('docx'),
  };
  const registry = new DocumentParserRegistry([mismatchedParser]);

  await assert.rejects(
    registry.parse('pdf', input),
    (error: unknown) =>
      error instanceof DocumentParserError && error.code === 'PARSER_FORMAT_MISMATCH',
  );
});

test('preserves a typed error code and optional cause', () => {
  const cause = new Error('Underlying parser failure');
  const error = new DocumentParserError('PARSER_FAILURE', 'Could not parse the document.', {
    cause,
  });

  assert.equal(error.code, 'PARSER_FAILURE');
  assert.equal(error.cause, cause);
});