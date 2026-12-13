import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import JSZip from 'jszip';
import { DocxPackageReader, DocumentParserError } from '../src/index.js';

const CONTENT_TYPES =
  '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>';
const DOCUMENT =
  '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Hello</w:t></w:r></w:p></w:body></w:document>';

async function makeDocx(options: {
  readonly documentXml?: string;
  readonly contentTypesXml?: string;
  readonly extraEntries?: number;
} = {}): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', options.contentTypesXml ?? CONTENT_TYPES);
  zip.file('word/document.xml', options.documentXml ?? DOCUMENT);
  for (let index = 0; index < (options.extraEntries ?? 0); index += 1) {
    zip.file(`custom/part-${index}.xml`, '<part/>');
  }
  return new Uint8Array(await zip.generateAsync({ type: 'uint8array' }));
}

function hasCode(code: string) {
  return (error: unknown) =>
    error instanceof DocumentParserError && error.code === code;
}

test('reads required package parts and retains optional XML parts', async () => {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', CONTENT_TYPES);
  zip.file('word/document.xml', DOCUMENT);
  zip.file('word/styles.xml', '<w:styles xmlns:w="urn:w"/>');
  const bytes = new Uint8Array(await zip.generateAsync({ type: 'uint8array' }));

  const result = await new DocxPackageReader().read(bytes);

  assert.equal(result.contentTypesXml, CONTENT_TYPES);
  assert.equal(result.documentXml, DOCUMENT);
  assert.equal(result.optionalParts.get('word/styles.xml'), '<w:styles xmlns:w="urn:w"/>');
  assert.ok(result.entryNames.includes('word/document.xml'));
});

test('rejects empty input and invalid ZIP data with stable errors', async () => {
  const reader = new DocxPackageReader();

  await assert.rejects(reader.read(new Uint8Array()), hasCode('INVALID_PARSER_INPUT'));
  await assert.rejects(
    reader.read(new TextEncoder().encode('not a zip')),
    hasCode('INVALID_DOCX_PACKAGE'),
  );
});

test('rejects packages missing required OOXML parts', async () => {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', CONTENT_TYPES);
  const bytes = new Uint8Array(await zip.generateAsync({ type: 'uint8array' }));

  await assert.rejects(
    new DocxPackageReader().read(bytes),
    hasCode('INVALID_DOCX_PACKAGE'),
  );
});

test('rejects malformed XML and prohibited DTD/entity declarations', async () => {
  await assert.rejects(
    new DocxPackageReader().read(
      await makeDocx({ documentXml: '<w:document><w:body></w:document>' }),
    ),
    hasCode('INVALID_DOCX_XML'),
  );

  await assert.rejects(
    new DocxPackageReader().read(
      await makeDocx({
        documentXml: '<!DOCTYPE doc [<!ENTITY x "unsafe">]><doc>&x;</doc>',
      }),
    ),
    hasCode('INVALID_DOCX_PACKAGE'),
  );
});

test('enforces archive byte, entry-count, total expansion and per-XML limits', async () => {
  const bytes = await makeDocx();

  await assert.rejects(
    new DocxPackageReader({ maxArchiveBytes: 1 }).read(bytes),
    hasCode('FILE_TOO_LARGE'),
  );

  await assert.rejects(
    new DocxPackageReader({ maxEntries: 1 }).read(bytes),
    hasCode('DOCX_RESOURCE_LIMIT_EXCEEDED'),
  );

  await assert.rejects(
    new DocxPackageReader({ maxUncompressedBytes: 1 }).read(bytes),
    hasCode('DOCX_RESOURCE_LIMIT_EXCEEDED'),
  );

  await assert.rejects(
    new DocxPackageReader({ maxXmlPartBytes: 10 }).read(bytes),
    hasCode('DOCX_RESOURCE_LIMIT_EXCEEDED'),
  );
});

test('enforces the ZIP entry-count limit with a multi-entry package', async () => {
  const bytes = await makeDocx({ extraEntries: 3 });

  await assert.rejects(
    new DocxPackageReader({ maxEntries: 2 }).read(bytes),
    hasCode('DOCX_RESOURCE_LIMIT_EXCEEDED'),
  );
});
