import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import JSZip from 'jszip';
import {
  DocxDocumentParser,
  DocumentParserRegistry,
  PdfDocumentParser,
} from '../src/index.js';
import type { ParserInput } from '../src/index.js';

const CONTENT_TYPES =
  '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>';

async function makeDocx(): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', CONTENT_TYPES);
  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
    <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
      xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
      <w:body>
        <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Jordan Lee</w:t></w:r></w:p>
        <w:p><w:r><w:t>Frontend Engineer</w:t></w:r></w:p>
        <w:tbl><w:tr><w:tc><w:p><w:r><w:t>Acme Ltd</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Senior Engineer</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
        <w:p><w:hyperlink r:id="rId1"><w:r><w:t>Portfolio</w:t></w:r></w:hyperlink></w:p>
      </w:body>
    </w:document>`,
  );
  zip.file(
    'word/styles.xml',
    '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/></w:style></w:styles>',
  );
  zip.file(
    'word/_rels/document.xml.rels',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://example.test" TargetMode="External"/></Relationships>',
  );
  return new Uint8Array(await zip.generateAsync({ type: 'uint8array' }));
}

function input(data: Uint8Array): ParserInput {
  return { fileName: 'resume.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', data };
}

test('adapts DOCX into the shared parsed-document contract and retains source evidence', async () => {
  const parsed = await new DocxDocumentParser().parse(input(await makeDocx()));

  assert.equal(parsed.format, 'docx');
  assert.equal(parsed.pageCount, 1);
  assert.match(parsed.text, /Jordan Lee/);
  assert.match(parsed.text, /Acme Ltd/);
  assert.equal(parsed.pages[0]?.blocks[0]?.kind, 'heading');

  const employer = parsed.pages[0]?.blocks.find((block) => block.text === 'Acme Ltd');
  assert.equal(employer?.source?.part, 'word/document.xml');
  assert.match(employer?.source?.containerPath ?? '', /tbl/);

  const portfolio = parsed.pages[0]?.blocks.find((block) => block.text === 'Portfolio');
  assert.equal(portfolio?.source?.hyperlinks?.[0]?.target, 'https://example.test');
  assert.equal(portfolio?.source?.hyperlinks?.[0]?.targetMode, 'External');
});

test('registers PDF and DOCX adapters behind one format registry', () => {
  const registry = new DocumentParserRegistry([
    new PdfDocumentParser(),
    new DocxDocumentParser(),
  ]);

  assert.equal(registry.has('pdf'), true);
  assert.equal(registry.has('docx'), true);
  assert.equal(registry.get('docx').name, 'roviq-docx');
});

test('rejects a valid DOCX package with no extractable body text', async () => {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', CONTENT_TYPES);
  zip.file('word/document.xml', '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body/></w:document>');
  await assert.rejects(
    new DocxDocumentParser().parse(input(new Uint8Array(await zip.generateAsync({ type: 'uint8array' })))),
    (error: unknown) => error instanceof Error && 'code' in error && error.code === 'NO_EXTRACTABLE_TEXT',
  );
});
