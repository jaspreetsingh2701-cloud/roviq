import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { PdfDocumentParser, DocumentParserError } from '../src/index.js';
import type { ParserInput } from '../src/index.js';

// Fixtures are text-encoded to keep the tiny PDF files reviewable in Git diffs.
async function readFixture(name: string): Promise<Uint8Array> {
  const encoded = await readFile(
    new URL(`../../test/fixtures/${name}.pdf.b64`, import.meta.url),
    'utf8',
  );

  return new Uint8Array(Buffer.from(encoded.trim(), 'base64'));
}

function createInput(data: Uint8Array): ParserInput {
  return {
    fileName: 'fixture.pdf',
    mimeType: 'application/pdf',
    data,
  };
}

test('extracts selectable text, page metadata, reading order, and geometry', async () => {
  const parser = new PdfDocumentParser();
  const input = createInput(await readFixture('one-page-resume'));
  const result = await parser.parse(input);

  assert.equal(result.format, 'pdf');
  assert.equal(result.pageCount, 1);
  assert.match(result.text, /Jaspreet Singh/);
  assert.equal(result.pages[0]?.pageNumber, 1);
  assert.equal(result.pages[0]?.width, 612);
  assert.equal(result.pages[0]?.height, 792);
  assert.equal(result.pages[0]?.blocks[0]?.readingOrder, 0);
  assert.ok(result.pages[0]?.blocks[0]?.bounds);
  assert.equal(result.parser.name, 'pdfjs-dist');
  assert.equal(result.parser.version, '6.5.438');
  assert.equal(result.reconstruction?.strategy, 'geometry-lines-v1');
  assert.match(result.reconstruction?.text ?? '', /Jaspreet Singh/);
  assert.equal(result.reconstruction?.pages[0]?.lines[0]?.sourceBlockIds.length, 1);
});

test('rejects bytes without a PDF signature before invoking PDF.js', async () => {
  const parser = new PdfDocumentParser();

  await assert.rejects(
    parser.parse(createInput(new Uint8Array([1, 2, 3, 4]))),
    (error: unknown) =>
      error instanceof DocumentParserError && error.code === 'UNSUPPORTED_DOCUMENT',
  );
});

test('maps malformed PDF input to a stable invalid-document error', async () => {
  const parser = new PdfDocumentParser();

  await assert.rejects(
    parser.parse(createInput(new TextEncoder().encode('%PDF-1.7\nnot a valid PDF'))),
    (error: unknown) =>
      error instanceof DocumentParserError && error.code === 'INVALID_DOCUMENT',
  );
});

test('enforces the configured byte limit', async () => {
  const parser = new PdfDocumentParser({ maxFileBytes: 10 });
  const input = createInput(await readFixture('one-page-resume'));

  await assert.rejects(
    parser.parse(input),
    (error: unknown) => error instanceof DocumentParserError && error.code === 'FILE_TOO_LARGE',
  );
});

test('enforces the configured page limit', async () => {
  const parser = new PdfDocumentParser({ maxPages: 0 });
  const input = createInput(await readFixture('one-page-resume'));

  await assert.rejects(
    parser.parse(input),
    (error: unknown) =>
      error instanceof DocumentParserError && error.code === 'PAGE_LIMIT_EXCEEDED',
  );
});

test('rejects a valid PDF that contains no selectable text', async () => {
  const parser = new PdfDocumentParser();
  const input = createInput(await readFixture('blank-page'));

  await assert.rejects(
    parser.parse(input),
    (error: unknown) =>
      error instanceof DocumentParserError && error.code === 'NO_EXTRACTABLE_TEXT',
  );
});