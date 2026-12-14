import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import JSZip from 'jszip';
import {
  DocxMammothConverter,
  DocxPackageReader,
  DocxSemanticMapper,
  DocxStructureExtractor,
} from '../src/index.js';

const CONTENT_TYPES =
  '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>';

async function makeResumeFixture(): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', CONTENT_TYPES);
  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
    <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
      xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
      <w:body>
        <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Alex Morgan</w:t></w:r></w:p>
        <w:p><w:r><w:t>Senior Software Engineer | New Delhi</w:t></w:r></w:p>
        <w:p><w:pPr><w:pStyle w:val="Heading2"/></w:pPr><w:r><w:t>Professional Summary</w:t></w:r></w:p>
        <w:p><w:r><w:t>Experienced engineer building accessible web platforms with React and TypeScript.</w:t></w:r></w:p>
        <w:p><w:pPr><w:pStyle w:val="Heading2"/></w:pPr><w:r><w:t>Experience</w:t></w:r></w:p>
        <w:tbl>
          <w:tr>
            <w:tc><w:p><w:r><w:t>Acme Technologies</w:t></w:r></w:p></w:tc>
            <w:tc><w:p><w:r><w:t>Senior Software Engineer</w:t></w:r></w:p></w:tc>
          </w:tr>
          <w:tr>
            <w:tc><w:p><w:r><w:t>2022–Present</w:t></w:r></w:p></w:tc>
            <w:tc><w:p><w:r><w:t>Led development of a React platform used by multiple product teams.</w:t></w:r></w:p></w:tc>
          </w:tr>
        </w:tbl>
        <w:p><w:pPr><w:pStyle w:val="Heading2"/></w:pPr><w:r><w:t>Core Skills</w:t></w:r></w:p>
        <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="4"/></w:numPr></w:pPr><w:r><w:t>React and TypeScript</w:t></w:r></w:p>
        <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="4"/></w:numPr></w:pPr><w:r><w:t>Node.js and API design</w:t></w:r></w:p>
        <w:p><w:hyperlink r:id="rId1"><w:r><w:t>Portfolio</w:t></w:r></w:hyperlink></w:p>
      </w:body>
    </w:document>`,
  );
  zip.file(
    'word/styles.xml',
    '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/></w:style><w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/></w:style></w:styles>',
  );
  zip.file(
    'word/numbering.xml',
    '<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:abstractNum w:abstractNumId="2"><w:lvl w:ilvl="0"><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/></w:lvl></w:abstractNum><w:num w:numId="4"><w:abstractNumId w:val="2"/></w:num></w:numbering>',
  );
  zip.file(
    'word/_rels/document.xml.rels',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://example.test/portfolio" TargetMode="External"/></Relationships>',
  );
  return new Uint8Array(await zip.generateAsync({ type: 'uint8array' }));
}

test('extracts a realistic resume fixture without flattening its structure', async () => {
  const bytes = await makeResumeFixture();
  const packageData = await new DocxPackageReader().read(bytes);
  const structure = new DocxStructureExtractor().extract(packageData);
  const semantic = new DocxSemanticMapper().map(structure);

  const paragraphs = structure.blocks.filter((block) => block.type === 'paragraph');
  const tables = structure.blocks.filter((block) => block.type === 'table');

  assert.equal(paragraphs[0]?.type, 'paragraph');
  if (paragraphs[0]?.type === 'paragraph') {
    assert.equal(paragraphs[0].text, 'Alex Morgan');
    assert.equal(paragraphs[0].kind, 'heading');
  }

  assert.ok(paragraphs.some((block) =>
    block.type === 'paragraph' && block.text.includes('Professional Summary'),
  ));
  assert.ok(paragraphs.some((block) =>
    block.type === 'paragraph' && block.kind === 'list-item' &&
    block.text === 'React and TypeScript',
  ));
  assert.equal(tables.length, 1);

  const experience = tables[0];
  assert.equal(experience?.type, 'table');
  if (experience?.type === 'table') {
    assert.equal(experience.rows.length, 2);
    assert.equal(experience.rows[0]?.cells[0]?.blocks[0]?.type, 'paragraph');
    const employer = experience.rows[0]?.cells[0]?.blocks[0];
    assert.equal(employer?.type, 'paragraph');
    if (employer?.type === 'paragraph') assert.equal(employer.text, 'Acme Technologies');
  }

  const portfolio = paragraphs.find((block) =>
    block.type === 'paragraph' && block.text === 'Portfolio',
  );
  assert.equal(portfolio?.type, 'paragraph');
  if (portfolio?.type === 'paragraph') {
    assert.equal(portfolio.hyperlinks[0]?.target, 'https://example.test/portfolio');
  }

  assert.ok(semantic.some((block) =>
    block.type === 'paragraph' && block.semanticKind === 'heading' &&
    block.text === 'Experience',
  ));
  assert.ok(semantic.some((block) => block.type === 'table'));
});

test('Mammoth conversion can interpret the same generated resume fixture', async () => {
  const bytes = await makeResumeFixture();
  const packageData = await new DocxPackageReader().read(bytes);
  const structure = new DocxStructureExtractor().extract(packageData);
  const result = await new DocxMammothConverter().convert(bytes, structure);

  assert.ok(result.html.includes('Alex Morgan'));
  assert.ok(result.html.includes('Acme Technologies'));
  assert.ok(result.reconciliation.mammothText.includes('React and TypeScript'));
  assert.ok(['matched', 'mismatch', 'no-text'].includes(result.reconciliation.status));
});
