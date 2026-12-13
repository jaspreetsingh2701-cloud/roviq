# Technical Checks

Use this as the engineering checklist for parsing, evaluation, security, and export.

## File Intake

- [ ] Validate extension, MIME type, file signature, and size.
- [ ] Reject malformed, encrypted, or unsupported files with clear messages.
- [ ] Protect against ZIP bombs and oversized DOCX archives.
- [ ] Keep uploads private and enforce ownership checks.

## PDF Checks

- [ ] Confirm selectable text and detect image-only/scanned pages.
- [ ] Extract text with page and coordinate information.
- [ ] Inspect reading order, columns, overlap, clipping, and text density.
- [ ] Detect repeated header/footer regions and image-dependent text.
- [ ] Check Unicode, bullets, symbols, and font extraction issues.

## DOCX Checks

- [ ] Inspect document XML, tables, text boxes, headers, and footers.
- [ ] Identify images and text embedded in drawing objects.
- [ ] Preserve paragraph and section order.
- [ ] Test exported DOCX in independent text extraction tools.

## Evaluation Quality

- [ ] Every finding has a rule ID, evidence, severity, and location.
- [ ] Scores are deterministic for the same input and rule-set version.
- [ ] Keep ATS compatibility, job match, and content quality separate.
- [ ] Test synonyms and contextual matches against false positives.
- [ ] Never treat an absent extraction as proof that information is absent.

## Export and Regression

- [ ] Verify exported PDF/DOCX content against the resume JSON.
- [ ] Check reading order, page breaks, clipping, and missing content.
- [ ] Run a regression suite whenever parser, rule, or template changes.
- [ ] Preserve old analysis results with their engine versions.

## Quality and Security

- [ ] Unit, integration, and Playwright tests run in CI.
- [ ] Validate input and escape rendered user content.
- [ ] Apply rate limits and safe error handling to upload endpoints.
- [ ] Define retention and deletion behaviour for uploaded files.
