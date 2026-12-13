import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { reconstructPageText } from '../src/text-reconstruction.js';
import type { ExtractedTextBlock } from '../src/types.js';

function block(
  id: string,
  text: string,
  readingOrder: number,
  x: number,
  y: number,
  width: number,
  height = 12,
): ExtractedTextBlock {
  return {
    id,
    text,
    pageNumber: 1,
    readingOrder,
    kind: 'paragraph',
    bounds: { x, y, width, height },
  };
}

test('joins adjacent fragments into words and uses geometry for spaces', () => {
  const result = reconstructPageText(1, 612, [
    block('a', 'F', 0, 28, 724, 12, 20),
    block('b', 'IRST', 1, 40, 730, 32, 14),
    block('c', 'N', 2, 78, 724, 14, 20),
    block('d', 'AME', 3, 92, 730, 31, 14),
  ]);

  assert.equal(result.page.text, 'FIRST NAME');
  assert.equal(result.page.lines.length, 1);
  assert.deepEqual(result.page.lines[0]?.sourceBlockIds, ['a', 'b', 'c', 'd']);
  assert.equal(result.page.readingOrderConfidence, 'heuristic');
});

test('reconstructs lines from top to bottom and preserves bullet text', () => {
  const result = reconstructPageText(1, 612, [
    block('second', 'Second experience bullet', 0, 30, 660, 180),
    block('first', '● First experience bullet', 1, 30, 700, 190),
    block('heading', 'WORK EXPERIENCE', 2, 30, 740, 140, 18),
  ]);

  assert.deepEqual(
    result.page.lines.map((line) => line.text),
    ['WORK EXPERIENCE', '● First experience bullet', 'Second experience bullet'],
  );
  assert.equal(result.page.lines[1]?.readingOrder, 1);
});

test('preserves source evidence and warns when a multi-column layout is suspected', () => {
  const result = reconstructPageText(1, 612, [
    block('left-1', 'Left one', 0, 30, 700, 100),
    block('right-1', 'Right one', 1, 360, 700, 100),
    block('left-2', 'Left two', 2, 30, 680, 100),
    block('right-2', 'Right two', 3, 360, 680, 100),
    block('left-3', 'Left three', 4, 30, 660, 100),
    block('right-3', 'Right three', 5, 360, 660, 100),
  ]);

  assert.equal(result.page.readingOrderConfidence, 'uncertain');
  assert.equal(result.warning?.code, 'READING_ORDER_UNCERTAIN');
  assert.ok(result.page.lines.every((line) => line.sourceBlockIds.length > 0));
  assert.match(result.warning?.message ?? '', /multiple text columns/);
});

test('keeps blocks without coordinates in their observed order', () => {
  const sourceBlocks: ExtractedTextBlock[] = [
    {
      id: 'one',
      text: 'First item',
      pageNumber: 1,
      readingOrder: 0,
      kind: 'paragraph',
    },
    {
      id: 'two',
      text: 'Second item',
      pageNumber: 1,
      readingOrder: 1,
      kind: 'paragraph',
    },
  ];

  const result = reconstructPageText(1, undefined, sourceBlocks);

  assert.equal(result.page.text, 'First item\nSecond item');
  assert.deepEqual(
    result.page.lines.map((line) => line.sourceBlockIds[0]),
    ['one', 'two'],
  );
  assert.equal(result.page.readingOrderConfidence, 'uncertain');
  assert.equal(result.warning?.code, 'READING_ORDER_UNCERTAIN');
});
