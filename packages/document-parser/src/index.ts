// Keep one public entry point so applications do not depend on internal file paths.
export { DocxPackageReader } from './docx-package-reader.js';
export type { DocxPackage, DocxPackageReaderOptions } from './docx-package-reader.js';
export { DocumentParserError } from './errors.js';
export type { DocumentParserErrorCode } from './errors.js';
export { PdfDocumentParser } from './pdf-parser.js';
export type { PdfParserOptions } from './pdf-parser.js';
export { DocumentParserRegistry } from './registry.js';
export type {
  DocumentBoundingBox,
  DocumentFormat,
  DocumentParser,
  ExtractedPage,
  ExtractedTextBlock,
  ParsedDocument,
  ReconstructedLine,
  ReconstructedPage,
  TextReconstruction,
  ParserInput,
  ParserWarning,
  ParserWarningCode,
  TextBlockKind,
} from './types.js';
