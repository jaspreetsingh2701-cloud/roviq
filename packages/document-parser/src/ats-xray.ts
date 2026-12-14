import type { ParsedDocument } from './types.js';

export type AtsXrayStatus = 'pass' | 'warning' | 'unknown' | 'not-assessed';

export interface AtsXrayDiagnostic {
  readonly id: string;
  readonly title: string;
  readonly status: AtsXrayStatus;
  readonly severity: 'high' | 'medium' | 'low';
  readonly summary: string;
  readonly evidence: readonly string[];
  readonly recommendation: string;
}

export interface AtsXrayReport {
  readonly version: '1.0.0';
  readonly format: ParsedDocument['format'];
  readonly summary: {
    readonly passed: number;
    readonly warnings: number;
    readonly unknown: number;
  };
  readonly diagnostics: readonly AtsXrayDiagnostic[];
  readonly limitations: readonly string[];
}

function diagnostic(
  id: string,
  title: string,
  status: AtsXrayStatus,
  severity: AtsXrayDiagnostic['severity'],
  summary: string,
  evidence: readonly string[],
  recommendation: string,
): AtsXrayDiagnostic {
  return { id, title, status, severity, summary, evidence, recommendation };
}

function countRepeatedBlocks(document: ParsedDocument): number {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const page of document.pages) {
    for (const block of page.blocks) {
      const normalized = block.text.replace(/\s+/g, ' ').trim().toLowerCase();
      if (normalized.length < 12) continue;
      if (seen.has(normalized)) repeated.add(normalized);
      seen.add(normalized);
    }
  }
  return repeated.size;
}

/**
 * Produces transparent parser diagnostics. A warning describes observed
 * structure, not an assertion that a resume will fail in a particular ATS.
 */
export function analyzeAtsXray(document: ParsedDocument): AtsXrayReport {
  const diagnostics: AtsXrayDiagnostic[] = [];
  const warnings = document.warnings;
  const reconstructionPages = document.reconstruction?.pages ?? [];
  const uncertainPages = reconstructionPages.filter(
    (page) => page.readingOrderConfidence === 'uncertain',
  );
  const multipleColumnWarnings = warnings.filter((warning) =>
    warning.message.toLowerCase().includes('multiple text columns'),
  );
  const repeatedBlocks = countRepeatedBlocks(document);

  if (document.format === 'pdf' && reconstructionPages.length > 0) {
    diagnostics.push(diagnostic(
      'reading-order',
      'Reading order',
      uncertainPages.length > 0 ? 'warning' : 'pass',
      'high',
      uncertainPages.length > 0
        ? 'The parser could not confidently reconstruct the order on every page.'
        : 'A geometry-based reading sequence was reconstructed for every page.',
      uncertainPages.map((page) => `Page ${page.pageNumber}: uncertain reconstruction`),
      'Compare the extracted sequence with the original PDF, especially where columns or positioned text are used.',
    ));
    diagnostics.push(diagnostic(
      'columns',
      'Multiple columns',
      multipleColumnWarnings.length > 0 ? 'warning' : 'pass',
      'medium',
      multipleColumnWarnings.length > 0
        ? 'The page geometry suggests a possible multi-column layout.'
        : 'The current geometry heuristic did not detect a multi-column pattern.',
      multipleColumnWarnings.map((warning) => warning.pageNumber ? `Page ${warning.pageNumber}: ${warning.message}` : warning.message),
      'Review the PDF visually and confirm that text is read in the intended order. This heuristic can miss or misclassify complex layouts.',
    ));
  } else {
    diagnostics.push(diagnostic(
      'reading-order',
      'Reading order',
      'unknown',
      'high',
      'The parser retained document source order, but it cannot verify visual reading order for this format.',
      ['DOCX source sequence is preserved; physical page positions are not available.'],
      'Review the exported or rendered document to confirm the intended reading sequence.',
    ));
    diagnostics.push(diagnostic(
      'columns',
      'Multiple columns',
      'unknown',
      'medium',
      'Column layout cannot be reliably assessed from the available DOCX extraction metadata.',
      [],
      'Inspect the document layout manually. No column-related compatibility conclusion is made.',
    ));
  }

  if (document.format === 'docx' && document.layout) {
    diagnostics.push(diagnostic(
      'tables',
      'Tables',
      document.layout.tables > 0 ? 'warning' : 'pass',
      'medium',
      document.layout.tables > 0
        ? `${document.layout.tables} table structure(s) were detected in the DOCX body.`
        : 'No table structures were detected in the DOCX body.',
      document.layout.tables > 0 ? [`Detected table count: ${document.layout.tables}`] : [],
      'Check that important information remains understandable when read in document order. Tables are not automatically incompatible with ATS software.',
    ));
    diagnostics.push(diagnostic(
      'headers-footers',
      'Headers and footers',
      document.layout.headers + document.layout.footers > 0 ? 'warning' : 'pass',
      'medium',
      document.layout.headers + document.layout.footers > 0
        ? `Detected ${document.layout.headers} header part(s) and ${document.layout.footers} footer part(s).`
        : 'No separate DOCX header or footer parts were detected.',
      [
        ...(document.layout.headers ? [`Header parts: ${document.layout.headers}`] : []),
        ...(document.layout.footers ? [`Footer parts: ${document.layout.footers}`] : []),
      ],
      'Keep essential contact details and role information in the main document body where possible. Detection does not establish whether a particular ATS can read these parts.',
    ));
  } else {
    diagnostics.push(diagnostic(
      'tables',
      'Tables',
      'unknown',
      'medium',
      'Table structure is not exposed by this parser for the uploaded format.',
      [],
      'Review the source document manually for layout tables.',
    ));
    diagnostics.push(diagnostic(
      'headers-footers',
      'Headers and footers',
      'unknown',
      'medium',
      'Header and footer structure is not exposed by this parser for the uploaded format.',
      [],
      'Review the source document manually for important content placed in headers or footers.',
    ));
  }

  const pageWarnings = warnings.filter((warning) =>
    ['PAGE_TEXT_MISSING', 'LOW_TEXT_DENSITY', 'READING_ORDER_UNCERTAIN', 'SEMANTIC_RECONCILIATION_MISMATCH', 'MAMMOTH_CONVERSION_WARNING', 'UNSUPPORTED_ELEMENTS_SKIPPED'].includes(warning.code),
  );
  diagnostics.push(diagnostic(
    'extraction-quality',
    'Extraction quality',
    pageWarnings.length > 0 ? 'warning' : 'pass',
    'high',
    pageWarnings.length > 0
      ? `${pageWarnings.length} parser warning(s) may affect extraction completeness or interpretation.`
      : 'No parser warnings were reported for the extracted document.',
    pageWarnings.map((warning) => warning.pageNumber ? `Page ${warning.pageNumber}: ${warning.message}` : warning.message),
    'Resolve or manually verify each extraction warning before relying on the parsed resume content.',
  ));

  diagnostics.push(diagnostic(
    'repeated-text',
    'Repeated text',
    repeatedBlocks > 0 ? 'warning' : 'pass',
    'low',
    repeatedBlocks > 0
      ? `${repeatedBlocks} repeated text fragment(s) were found across extracted blocks.`
      : 'No repeated text fragments were detected.',
    repeatedBlocks > 0 ? [`Repeated fragments: ${repeatedBlocks}`] : [],
    'Check whether repeated fragments are intentional (for example, a repeated page header) or indicate duplicated content.',
  ));

  return {
    version: '1.0.0',
    format: document.format,
    summary: {
      passed: diagnostics.filter((item) => item.status === 'pass').length,
      warnings: diagnostics.filter((item) => item.status === 'warning').length,
      unknown: diagnostics.filter((item) => item.status === 'unknown' || item.status === 'not-assessed').length,
    },
    diagnostics,
    limitations: [
      'These checks describe parser-observed structure; they do not predict a specific ATS result or hiring outcome.',
      'PDF column detection is heuristic and can produce false positives or false negatives.',
      'DOCX source order is available, but visual reading order and exact rendered page positions are not verified.',
      'A detected table, header or footer is a review prompt, not proof of ATS incompatibility.',
      'Scanned/image-only PDFs are not supported; OCR is not performed.',
    ],
  };
}
