import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import JSZip from 'jszip';
import { DocxPackageReader, DocxStructureExtractor } from '../src/index.js';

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
        <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Profile</w:t></w:r></w:p>
        <w:p><w:r><w:t>Senior </w:t></w:r><w:hyperlink r:id="rId1"><w:r><w:t>Engineer</w:t></w:r></w:hyperlink></w:p>
        <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="7"/></w:numPr></w:pPr><w:r><w:t>React</w:t></w:r></w:p>
        <w:tbl>
          <w:tr>
            <w:tc><w:p><w:r><w:t>Company</w:t></w:r></w:p></w:tc>
            <w:tc><w:p><w:r><w:t>Roviq</w:t></w:r></w:p><w:p><w:r><w:t>Platform</w:t></w:r></w:p></w:tc>
          </w:tr>
        </w:tbl>
      </w:body>
    </w:document>`,
  );
  zip.file(
    'word/styles.xml',
    '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/></w:style></w:styles>',
  );
  zip.file(
    'word/numbering.xml',
    '<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:abstractNum w:abstractNumId="3"><w:lvl w:ilvl="0"><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/></w:lvl></w:abstractNum><w:num w:numId="7"><w:abstractNumId w:val="3"/></w:num></w:numbering>',
  );
  zip.file(
    'word/_rels/document.xml.rels',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://example.com" TargetMode="External"/></Relationships>',
  );
  return new Uint8Array(await zip.generateAsync({ type: 'uint8array' }));
}

test('extracts ordered paragraphs, runs, headings, lists, hyperlinks, and tables', async () => {
  const packageData = await new DocxPackageReader().read(await makeDocx());
  const result = new DocxStructureExtractor().extract(packageData);

  assert.equal(result.sourcePart, 'word/document.xml');
  assert.deepEqual(result.blocks.map((block) => block.type), [
    'paragraph',
    'paragraph',
    'paragraph',
    'table',
  ]);

  const [heading, linkedParagraph, listItem, table] = result.blocks;
  assert.equal(heading?.type, 'paragraph');
  if (heading?.type === 'paragraph') {
    assert.equal(heading.text, 'Profile');
    assert.equal(heading.kind, 'heading');
    assert.equal(heading.styleId, 'Heading1');
    assert.equal(heading.styleName, 'heading 1');
    assert.equal(heading.sourcePart, 'word/document.xml');
  }

  assert.equal(linkedParagraph?.type, 'paragraph');
  if (linkedParagraph?.type === 'paragraph') {
    assert.equal(linkedParagraph.text, 'Senior Engineer');
    assert.deepEqual(linkedParagraph.runs.map((run) => run.text), ['Senior ', 'Engineer']);
    assert.deepEqual(linkedParagraph.hyperlinks, [{
      relationshipId: 'rId1',
      target: 'https://example.com',
      targetMode: 'External',
      text: 'Engineer',
    }]);
  }

  assert.equal(listItem?.type, 'paragraph');
  if (listItem?.type === 'paragraph') {
    assert.equal(listItem.kind, 'list-item');
    assert.deepEqual(listItem.numbering, {
      numId: '7',
      level: 0,
      format: 'bullet',
      levelText: '•',
    });
  }

  assert.equal(table?.type, 'table');
  if (table?.type === 'table') {
    assert.equal(table.rows.length, 1);
    assert.equal(table.rows[0]?.cells.length, 2);
    const secondCell = table.rows[0]?.cells[1];
    assert.deepEqual(
      secondCell?.blocks.map((block) => block.type === 'paragraph' ? block.text : 'table'),
      ['Roviq', 'Platform'],
    );
  }

  const orders = [
    ...result.blocks.flatMap((block) =>
      block.type === 'paragraph'
        ? [block.readingOrder]
        : [block.readingOrder, ...block.rows.flatMap((row) =>
            row.cells.flatMap((cell) => cell.blocks.map((child) => child.readingOrder)),
          )],
    ),
  ];
  assert.deepEqual(orders, [...orders].sort((a, b) => a - b));
  assert.equal(new Set(orders).size, orders.length);
});

test('returns an empty structure for a valid package with an empty body', async () => {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', CONTENT_TYPES);
  zip.file('word/document.xml', '<w:document xmlns:w="urn:w"><w:body/></w:document>');
  const bytes = new Uint8Array(await zip.generateAsync({ type: 'uint8array' }));
  const packageData = await new DocxPackageReader().read(bytes);

  assert.deepEqual(new DocxStructureExtractor().extract(packageData).blocks, []);
});
