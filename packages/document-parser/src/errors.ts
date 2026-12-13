// Stable error codes let the API map parser failures to safe HTTP responses
// without inspecting error-message text.
export type DocumentParserErrorCode =
  | 'PARSER_NOT_REGISTERED'
  | 'DUPLICATE_PARSER'
  | 'PARSER_FORMAT_MISMATCH'
  | 'INVALID_PARSER_INPUT'
  | 'UNSUPPORTED_DOCUMENT'
  | 'INVALID_DOCUMENT'
  | 'ENCRYPTED_DOCUMENT'
  | 'FILE_TOO_LARGE'
  | 'PAGE_LIMIT_EXCEEDED'
  | 'NO_EXTRACTABLE_TEXT'
  | 'PARSER_FAILURE'
  | 'INVALID_DOCX_PACKAGE'
  | 'INVALID_DOCX_XML'
  | 'DOCX_RESOURCE_LIMIT_EXCEEDED';

export class DocumentParserError extends Error {
  constructor(
    public readonly code: DocumentParserErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'DocumentParserError';
  }
}