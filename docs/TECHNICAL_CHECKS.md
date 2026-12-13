# Technical Checks

Engineering checklist for V1 parsing, evaluation, privacy, and deployment.

## File Intake
- [ ] Accept PDF and DOCX only; reject scanned/image-only PDFs, DOC, and image uploads in V1.
- [ ] Validate extension, MIME type, file signature, size, and page/archive limits.
- [ ] Reject malformed, encrypted, or unsupported files with clear messages.
- [ ] Protect against ZIP bombs and oversized DOCX archives.
- [ ] Store files in private Supabase Storage; enforce ownership in NestJS.

## PDF Checks
- [ ] Confirm selectable text; reject image-only/scanned documents in V1.
- [ ] Extract text with page and coordinate information.
- [ ] Inspect reading order, columns, overlap, clipping, and text density.
- [ ] Detect repeated header/footer regions and image-dependent text.
- [ ] Check Unicode, bullets, symbols, and font extraction issues.

## DOCX Checks
- [ ] Inspect document XML, tables, text boxes, headers, and footers.
- [ ] Identify images and text embedded in drawing objects.
- [ ] Preserve paragraph and section order.
- [ ] Test extraction independently.

## Evaluation Quality
- [ ] Keep ATS (30/25/15/15/10/5), Job Match, and Content Quality scores independent.
- [ ] Version scoring rules, synonym dictionaries, and engine versions.
- [ ] Every finding has a rule ID, evidence, severity, and location.
- [ ] Simulate Points Impact; avoid fixed rewards and double-counting.
- [ ] Test aliases, contextual matches, and false positives.
- [ ] Never treat absent extraction as proof that information is absent.

## Data, Privacy, and Security
- [ ] Keep structured data in PostgreSQL and file bytes in private Supabase Storage.
- [ ] Verify Supabase tokens and resource ownership in NestJS.
- [ ] Use short-lived signed access where needed; no public buckets or permanent public URLs.
- [ ] Keep secrets in environment configuration; separate development and production.
- [ ] Define separate source-document deletion and full-resume deletion flows.
- [ ] Document backup retention and expiry; clean temporary processing files.
- [ ] Avoid logging resume content or personal document data.

## Deployment and Quality
- [ ] Deploy Next.js to Vercel and NestJS API to Render.
- [ ] Restrict CORS, use HTTPS, rate-limit upload endpoints, and return safe errors.
- [ ] Run lint, type checks, unit/integration tests, and Playwright tests in CI.
- [ ] Verify PDF/DOCX export content, reading order, page breaks, and clipping.
- [ ] Preserve historical analysis with its engine and ruleset versions.
