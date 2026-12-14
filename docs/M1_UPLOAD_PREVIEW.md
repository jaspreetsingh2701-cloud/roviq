# Resume Upload Preview

The web app now provides an early end-to-end upload and extraction preview.

## Flow

1. Select a PDF or DOCX file (maximum 20 MB).
2. The Next.js Node.js route validates the extension and size.
3. The shared parser registry selects PDF.js or the DOCX parser.
4. Extracted blocks are passed to `normalizeResume`.
5. The browser displays detected contact details, summary, skills, warnings, unclassified blocks, and raw extracted text.

## Endpoint

`POST /api/resume/parse` using `multipart/form-data` with a `file` field.

The endpoint returns a normalized draft and parser evidence. Parser errors are mapped to safe HTTP responses. The route does not write the uploaded bytes or parsed content to persistent storage.

## Current limitations

- No authentication, ownership model, persistent storage, or retention workflow yet.
- The result is a preview, not a saved resume.
- Scanned/image-only PDFs and OCR are not supported.
- Experience, education, certification, and project section mapping is not complete.
- Review fields are not yet editable or confirmable.

These are explicit follow-up milestones; the UI does not present the preview as a completed or saved resume.
