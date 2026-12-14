import { strict as assert } from 'node:assert';
import type { DocxStructure } from '../src/docx-structure-extractor.js';
import { test } from 'node:test';
import JSZip from 'jszip';
import {
  DocxMammothConverter,
  DocxPackageReader,
  DocxStructureExtractor,
  DocumentParserError,
} from '../src/index.js';

const CONTENT_TYPES = `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

async function makeDocx(): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', CONTENT_TYPES);
  zip.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8"?>
  <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
    <w:body>
      <w:p><w:r><w:t>Jaspreet Singh</w:t></w:r></w:p>
      <w:p><w:r><w:t>React engineer</w:t></w:r></w:p>
      <w:sectPr/>
    </w:body>
  </w:document>`);
  return new Uint8Array(await zip.generateAsync({ type: 'uint8array' }));
}

test('converts DOCX to semantic HTML and reconciles text with OOXML', async () => {
  const data = await makeDocx();
  const pkg = await new DocxPackageReader().read(data);
  const structure = new DocxStructureExtractor().extract(pkg);
  const result = await new DocxMammothConverter().convert(data, structure);

  assert.match(result.html, /<p>Jaspreet Singh<\/p>/);
  assert.match(result.html, /<p>React engineer<\/p>/);
  assert.equal(result.reconciliation.status, 'matched');
  assert.equal(result.reconciliation.ooxmlText, 'Jaspreet Singh React engineer');
  assert.equal(result.reconciliation.mammothText, 'Jaspreet Singh React engineer');
  assert.ok(Array.isArray(result.messages));
});

test('rejects empty input before invoking Mammoth', async () => {
  const structure: DocxStructure = { sourcePart: 'word/document.xml', blocks: [], relationships: [] };
  await assert.rejects(
    new DocxMammothConverter().convert(new Uint8Array(), structure),
    (error: unknown) =>
      error instanceof DocumentParserError && error.code === 'INVALID_PARSER_INPUT',
  );
});

test('enforces the configured conversion input limit', async () => {
  const structure: DocxStructure = { sourcePart: 'word/document.xml', blocks: [], relationships: [] };
  await assert.rejects(
    new DocxMammothConverter({ maxInputBytes: 1 }).convert(
      new Uint8Array([1, 2]),
      structure,
    ),
    (error: unknown) =>
      error instanceof DocumentParserError && error.code === 'FILE_TOO_LARGE',
  );
});

test('reports a mismatch without changing the source OOXML text', async () => {
  const data = await makeDocx();
  const pkg = await new DocxPackageReader().read(data);
  const structure = new DocxStructureExtractor().extract(pkg);
  const altered = {
    ...structure,
    blocks: structure.blocks.map((block) =>
      block.type === 'paragraph' ? { ...block, text: 'Changed source text' } : block,
    ),
  };
  const result = await new DocxMammothConverter().convert(data, altered);

  assert.equal(result.reconciliation.status, 'mismatch');
  assert.equal(result.reconciliation.ooxmlText, 'Changed source text Changed source text');
  assert.equal(result.reconciliation.mammothText, 'Jaspreet Singh React engineer');
});
