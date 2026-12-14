import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { DocxStructure } from '../src/docx-structure-extractor.js';
import { DocxSemanticMapper } from '../src/docx-semantic-mapper.js';

test('maps OOXML paragraph classifications without losing source evidence', () => {
  const structure: DocxStructure = {
    sourcePart: 'word/document.xml',
    relationships: [],
    blocks: [
      {
        type: 'paragraph',
        id: 'docx-p-1',
        sourcePart: 'word/document.xml',
        sourceElement: '/document/body/p[1]',
        readingOrder: 1,
        text: 'Experience',
        kind: 'heading',
        styleId: 'Heading1',
        styleName: 'heading 1',
        runs: [{ text: 'Experience' }],
        hyperlinks: [],
      },
      {
        type: 'paragraph',
        id: 'docx-p-2',
        sourcePart: 'word/document.xml',
        sourceElement: '/document/body/p[2]',
        readingOrder: 2,
        text: 'Built React applications',
        kind: 'list-item',
        numbering: { numId: '4', level: 0, format: 'bullet', levelText: '•' },
        runs: [{ text: 'Built React applications' }],
        hyperlinks: [],
      },
    ],
  };

  const result = new DocxSemanticMapper().map(structure);
  assert.deepEqual(result.map((block) => block.semanticKind), ['heading', 'list-item']);
  const heading = result[0];
  assert.equal(heading?.type, 'paragraph');
  if (heading?.type === 'paragraph') {
    assert.equal(heading.sourceElement, '/document/body/p[1]');
    assert.equal(heading.text, 'Experience');
  }
  const listItem = result[1];
  assert.equal(listItem?.type, 'paragraph');
  if (listItem?.type === 'paragraph') {
    assert.equal(listItem.readingOrder, 2);
    assert.equal(listItem.numbering?.format, 'bullet');
  }
});

test('preserves table, cell, and nested paragraph boundaries', () => {
  const structure: DocxStructure = {
    sourcePart: 'word/document.xml',
    relationships: [],
    blocks: [{
      type: 'table',
      id: 'docx-t-1',
      sourcePart: 'word/document.xml',
      sourceElement: '/document/body/tbl[1]',
      readingOrder: 1,
      rows: [{
        sourceElement: '/document/body/tbl[1]/tr[1]',
        cells: [{
          sourceElement: '/document/body/tbl[1]/tr[1]/tc[1]',
          blocks: [{
            type: 'paragraph',
            id: 'docx-p-1',
            sourcePart: 'word/document.xml',
            sourceElement: '/document/body/tbl[1]/tr[1]/tc[1]/p[1]',
            readingOrder: 2,
            text: 'Acme',
            kind: 'paragraph',
            runs: [{ text: 'Acme' }],
            hyperlinks: [],
          }],
        }],
      }],
    }],
  };

  const result = new DocxSemanticMapper().map(structure);
  const table = result[0];
  assert.equal(table?.type, 'table');
  if (table?.type !== 'table') return;
  assert.equal(table.semanticKind, 'table');
  const paragraph = table.rows[0]?.cells[0]?.blocks[0];
  assert.equal(paragraph?.type, 'paragraph');
  if (paragraph?.type === 'paragraph') assert.equal(paragraph.text, 'Acme');
});
