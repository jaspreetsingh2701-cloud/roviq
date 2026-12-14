// Supported formats are intentionally limited to the V1 product decision.
export type DocumentFormat = 'pdf' | 'docx';

// The caller supplies bytes and an explicit format; filename and MIME type are
// descriptive metadata, not proof that the uploaded bytes are safe or valid.
export interface ParserInput {
  readonly fileName: string;
  readonly mimeType: string;
  readonly data: Uint8Array;
}

// Coordinates use the source page's coordinate system. A parser may omit them
// when the source format or extraction library cannot provide reliable geometry.
export interface DocumentBoundingBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export type TextBlockKind =
  | 'heading'
  | 'paragraph'
  | 'list-item'
  | 'table-cell'
  | 'header'
  | 'footer'
  | 'unknown';

// A block is the smallest useful text/layout unit exposed to later ATS checks.
// readingOrder preserves the parser's observed sequence instead of guessing a new one.
export interface ExtractedTextBlock {
  /** Original format location; DOCX paths preserve the OOXML source and table-cell context. */
  readonly source?: {
    readonly part: string;
    readonly element: string;
    readonly containerPath?: string;
    readonly hyperlinks?: readonly {
      readonly text: string;
      readonly target?: string;
      readonly targetMode?: string;
    }[];
  };
  readonly id: string;
  readonly text: string;
  readonly pageNumber: number;
  readonly readingOrder: number;
  readonly kind: TextBlockKind;
  readonly bounds?: DocumentBoundingBox;
}

export interface ExtractedPage {
  readonly pageNumber: number;
  readonly width?: number;
  readonly height?: number;
  readonly text: string;
  readonly blocks: readonly ExtractedTextBlock[];
}

export type ParserWarningCode =
  | 'LOW_TEXT_DENSITY'
  | 'READING_ORDER_UNCERTAIN'
  | 'UNSUPPORTED_ELEMENTS_SKIPPED'
  | 'PAGE_TEXT_MISSING'
  | 'SEMANTIC_RECONCILIATION_MISMATCH'
  | 'MAMMOTH_CONVERSION_WARNING';

export interface ParserWarning {
  readonly code: ParserWarningCode;
  readonly message: string;
  readonly pageNumber?: number;
}


export interface ReconstructedLine {
  readonly id: string;
  readonly pageNumber: number;
  readonly readingOrder: number;
  readonly text: string;
  // Links the normalized line back to the untouched PDF.js text items.
  readonly sourceBlockIds: readonly string[];
  readonly bounds?: DocumentBoundingBox;
}

export interface ReconstructedPage {
  readonly pageNumber: number;
  readonly text: string;
  readonly lines: readonly ReconstructedLine[];
  // Heuristic means geometry was usable; uncertain means layout needs review.
  readonly readingOrderConfidence: 'heuristic' | 'uncertain';
}

export interface TextReconstruction {
  readonly strategy: string;
  readonly text: string;
  readonly pages: readonly ReconstructedPage[];
}

export interface ParsedDocument {
  readonly format: DocumentFormat;
  readonly fileName: string;
  readonly mimeType: string;
  readonly pageCount: number;
  readonly text: string;
  readonly pages: readonly ExtractedPage[];
  // Optional so future format adapters can expose their own reconstruction strategy.
  readonly reconstruction?: TextReconstruction;
  readonly layout?: {
    readonly tables: number;
    readonly headers: number;
    readonly footers: number;
  };
  readonly parser: {
    readonly name: string;
    readonly version: string;
  };
  readonly warnings: readonly ParserWarning[];
}

// Each format-specific implementation fulfils this contract. PDF.js and the
// DOCX implementation will be added in later, independently tested changes.
export interface DocumentParser {
  readonly format: DocumentFormat;
  readonly name: string;
  readonly version: string;
  parse(input: ParserInput): Promise<ParsedDocument>;
}