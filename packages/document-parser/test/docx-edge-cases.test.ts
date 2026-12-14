import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import JSZip from 'jszip';
import { DocxPackageReader, DocxStructureExtractor, DocumentParserError } from '../src/index.js';

const CONTENT_TYPES =
  '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>';

async function makePackage(documentXml: string, addParts?: (zip: JSZip) => void): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', CONTENT_TYPES);
  zip.file('word/document.xml', documentXml);
  addParts?.(zip);
  return new Uint8Array(await zip.generateAsync({ type: 'uint8array' }));
}

function hasCode(code: string) {
  return (error: unknown) => error instanceof DocumentParserError && error.code === code;
}

test('rejects invalid UTF-8 in an optional XML part', async () => {
  const bytes = await makePackage(
    '<w:document xmlns:w="urn:w"><w:body/></w:document>',
    (zip) => zip.file('word/styles.xml', new Uint8Array([0xc3, 0x28])),
  );

  await assert.rejects(new DocxPackageReader().read(bytes), hasCode('INVALID_DOCX_XML'));
});

test('rejects malformed relationship XML instead of silently ignoring it', async () => {
  const bytes = await makePackage(
    '<w:document xmlns:w="urn:w"><w:body/></w:document>',
    (zip) => zip.file('word/_rels/document.xml.rels', '<Relationships><Relationship></Relationships>'),
  );

  await assert.rejects(new DocxPackageReader().read(bytes), hasCode('INVALID_DOCX_XML'));
});

test('preserves nested tables and mixed paragraph/table order inside a cell', async () => {
  const xml = `<w:document xmlns:w="urn:w"><w:body><w:tbl><w:tr><w:tc>
    <w:p><w:r><w:t>Before</w:t></w:r></w:p>
    <w:tbl><w:tr><w:tc><w:p><w:r><w:t>Nested</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
    <w:p><w:r><w:t>After</w:t></w:r></w:p>
  </w:tc></w:tr></w:tbl></w:body></w:document>`;
  const packageData = await new DocxPackageReader().read(await makePackage(xml));
  const structure = new DocxStructureExtractor().extract(packageData);
  const outer = structure.blocks[0];

  assert.equal(outer?.type, 'table');
  if (outer?.type !== 'table') return;
  const cellBlocks = outer.rows[0]?.cells[0]?.blocks ?? [];
  assert.deepEqual(cellBlocks.map((block) => block.type), ['paragraph', 'table', 'paragraph']);
  const nested = cellBlocks[1];
  assert.equal(nested?.type, 'table');
  if (nested?.type === 'table') {
    assert.equal(nested.rows[0]?.cells[0]?.blocks[0]?.type, 'paragraph');
  }
  const orders = [outer.readingOrder, ...cellBlocks.map((block) => block.readingOrder)];
  assert.deepEqual(orders, [...orders].sort((a, b) => a - b));
});

test('retains tabs and line breaks in paragraph text and run text', async () => {
  const xml = `<w:document xmlns:w="urn:w"><w:body><w:p><w:r>
    <w:t>First</w:t><w:tab/><w:t>Second</w:t><w:br/><w:t>Third</w:t>
  </w:r></w:p></w:body></w:document>`;
  const packageData = await new DocxPackageReader().read(await makePackage(xml));
  const structure = new DocxStructureExtractor().extract(packageData);
  const paragraph = structure.blocks[0];

  assert.equal(paragraph?.type, 'paragraph');
  if (paragraph?.type === 'paragraph') {
    assert.equal(paragraph.text, 'First\tSecond\nThird');
    assert.equal(paragraph.runs[0]?.text, 'First\tSecond\nThird');
  }
});
