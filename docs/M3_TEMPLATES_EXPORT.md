# M3.4 — ATS-friendly templates and export

## Scope

- Provide three single-column templates: Classic, Modern, and Compact.
- Keep the same resume content across templates; templates change presentation only.
- Export DOCX locally in the browser using a minimal Office Open XML package.
- Produce PDF through the browser's print dialog with an A4 print stylesheet.
- Keep the print document text-first: no columns, tables, icons, images, or floating text boxes.

## Content preservation

The DOCX exporter emits contact details, links, summary, skills, and every populated field from experience, education, projects, certifications, and custom sections. Unknown fields are retained as labelled text rather than silently discarded.

The package tests reopen the generated ZIP/DOCX and inspect the document XML for representative values from every supported section, including XML escaping. This is a structural/content-preservation check, not a full Microsoft Word rendering test.

## Export behavior

- Export uses the current in-memory editor draft; it does not require saving first.
- DOCX generation runs locally and does not upload resume content to a server.
- PDF export opens the browser print flow. Select **Save as PDF** as the destination.
- The selected template is applied to both formats.
- Invalid section JSON blocks export until the draft is corrected.

## V1 limitations

- PDF output depends on the browser's print engine and user-selected print settings.
- DOCX uses standard paragraphs and styles; advanced Word features and pixel-perfect pagination are not supported.
- No claim is made that a generated document will receive a particular ATS score or pass every parser.
- Validate exported files in common office software and representative ATS parsers before declaring the milestone complete.

## Validation

Run:

```bash
pnpm --filter @roviq/document-parser test
pnpm check
```
