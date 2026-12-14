import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { analyzeAtsXray } from '../src/ats-xray.js';
import type { ParsedDocument } from '../src/types.js';

function parsedDocument(overrides: Partial<ParsedDocument> = {}): ParsedDocument {
  return {
    format: 'pdf',
    fileName: 'resume.pdf',
    mimeType: 'application/pdf',
    pageCount: 1,
    text: 'Jordan Lee\nFrontend Engineer',
    pages: [{
      pageNumber: 1,
      width: 612,
      height: 792,
      text: 'Jordan Lee\nFrontend Engineer',
      blocks: [
        { id: 'b1', text: 'Jordan Lee', pageNumber: 1, readingOrder: 0, kind: 'paragraph', bounds: { x: 40, y: 700, width: 100, height: 12 } },
        { id: 'b2', text: 'Frontend Engineer', pageNumber: 1, readingOrder: 1, kind: 'paragraph', bounds: { x: 40, y: 680, width: 130, height: 12 } },
      ],
    }],
    reconstruction: {
      strategy: 'geometry-lines-v1',
      text: 'Jordan Lee\nFrontend Engineer',
      pages: [{
        pageNumber: 1,
        text: 'Jordan Lee\nFrontend Engineer',
        readingOrderConfidence: 'heuristic',
        lines: [],
      }],
    },
    parser: { name: 'pdfjs-dist', version: '6.5.438' },
    warnings: [],
    ...overrides,
  };
}

test('reports geometry-backed PDF order and column checks as passed when no warning exists', () => {
  const report = analyzeAtsXray(parsedDocument());
  assert.equal(report.summary.passed, 4);
  assert.equal(report.summary.warnings, 0);
  assert.equal(report.summary.unknown, 2);
  assert.equal(report.diagnostics.find((item) => item.id === 'reading-order')?.status, 'pass');
  assert.equal(report.diagnostics.find((item) => item.id === 'columns')?.status, 'pass');
});

test('surfaces uncertain PDF order and possible columns as review warnings', () => {
  const report = analyzeAtsXray(parsedDocument({
    warnings: [{
      code: 'READING_ORDER_UNCERTAIN',
      message: 'This page may contain multiple text columns.',
      pageNumber: 1,
    }],
    reconstruction: {
      strategy: 'geometry-lines-v1',
      text: 'Jordan Lee',
      pages: [{
        pageNumber: 1,
        text: 'Jordan Lee',
        readingOrderConfidence: 'uncertain',
        lines: [],
      }],
    },
  }));
  assert.equal(report.diagnostics.find((item) => item.id === 'reading-order')?.status, 'warning');
  assert.equal(report.diagnostics.find((item) => item.id === 'columns')?.status, 'warning');
});

test('reports DOCX tables and header/footer parts without claiming incompatibility', () => {
  const report = analyzeAtsXray(parsedDocument({
    format: 'docx',
    fileName: 'resume.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    layout: { tables: 1, headers: 1, footers: 0 },
    reconstruction: undefined,
  }));
  assert.equal(report.diagnostics.find((item) => item.id === 'tables')?.status, 'warning');
  assert.equal(report.diagnostics.find((item) => item.id === 'headers-footers')?.status, 'warning');
  assert.match(report.diagnostics.find((item) => item.id === 'tables')?.recommendation ?? '', /not automatically incompatible/i);
});

test('marks unavailable DOCX visual checks as unknown', () => {
  const report = analyzeAtsXray(parsedDocument({
    format: 'docx',
    fileName: 'resume.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    layout: { tables: 0, headers: 0, footers: 0 },
    reconstruction: undefined,
  }));
  assert.equal(report.diagnostics.find((item) => item.id === 'reading-order')?.status, 'unknown');
  assert.equal(report.diagnostics.find((item) => item.id === 'columns')?.status, 'unknown');
});

test('flags repeated extracted text and parser warnings', () => {
  const base = parsedDocument();
  const repeated = base.pages[0]!.blocks[1]!;
  const report = analyzeAtsXray(parsedDocument({
    pages: [{
      ...base.pages[0]!,
      blocks: [...base.pages[0]!.blocks, { ...repeated, id: 'b3', readingOrder: 2 }],
    }],
    warnings: [{ code: 'LOW_TEXT_DENSITY', message: 'Very little selectable text.', pageNumber: 1 }],
  }));
  assert.equal(report.diagnostics.find((item) => item.id === 'repeated-text')?.status, 'warning');
  assert.equal(report.diagnostics.find((item) => item.id === 'extraction-quality')?.status, 'warning');
});
