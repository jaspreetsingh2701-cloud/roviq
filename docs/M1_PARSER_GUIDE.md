# M1.1–M1.2 — Document Parser Guide

**Status:** Parser foundation and PDF text extraction  
**Package:** `@roviq/document-parser`  
**Milestone:** M1 — Resume Parsing

This guide explains the parser boundary and the first real format adapter. It is a learning companion to the implementation.

## 1. Why a separate parser package?

Document extraction is a domain capability, not a controller responsibility.

Keeping it in `packages/document-parser` means:
- PDF and DOCX implementations can be developed and tested independently.
- NestJS coordinates the workflow without owning file-format logic.
- Parser output can be shared by the API and future extraction-review UI.
- A future parser library can be replaced without redesigning the API.

## 2. Package map

| File | Responsibility |
|---|---|
| `package.json` | Workspace metadata, pinned PDF.js/JSZip/XML parser dependencies, and package scripts. |
| `tsconfig.json` | Strict TypeScript settings and native Node ESM output. |
| `src/types.ts` | Shared input, output, page, text-block, geometry, warning, and parser interfaces. |
| `src/errors.ts` | Stable error codes and the `DocumentParserError` class. |
| `src/registry.ts` | Registers one parser per format and routes parse requests. |
| `src/pdf-parser.ts` | PDF.js adapter: validation, raw text extraction, metadata, geometry, warnings, and resource cleanup. |
| `src/docx-package-reader.ts` | Bounded JSZip intake, DOCX required-part checks, uncompressed-size limits, and safe XML validation (M1.3.1). |
| `src/docx-structure-extractor.ts` | OOXML body-order extraction for paragraphs, runs, tables, styles, numbering, and hyperlink relationships (M1.3.2). |
| `src/docx-semantic-mapper.ts` | Source-backed semantic projection for heading, paragraph, list-item, and table blocks (M1.3.3a). |
| `src/text-reconstruction.ts` | Deterministic geometry-based line reconstruction with source-block provenance and uncertainty warnings. |
| `src/index.ts` | Public package exports. |
| `test/registry.test.ts` | Parser-registry contract tests. |
| `test/pdf-parser.test.ts` | Raw PDF extraction and reconstructed-output integration tests. |
| `test/text-reconstruction.test.ts` | Geometry, spacing, line grouping, source provenance, and uncertain-layout tests. |
| `test/docx-package-reader.test.ts` | DOCX package validation, malformed ZIP/XML, and resource-limit tests. |
| `test/docx-structure-extractor.test.ts` | DOCX paragraph, run, table, heading, list, hyperlink, and reading-order tests. |
| `test/docx-semantic-mapper.test.ts` | Semantic projection, source provenance, and table/cell-boundary tests. |
| `test/fixtures/*.pdf.b64` | Small, reviewable text-encoded PDF fixtures. |

## 3. What PDF.js does

PDF.js is Mozilla's PDF parsing and rendering library. Roviq uses its display API to read a PDF's page tree and text content; it does not render pages to a canvas.

The adapter calls:
1. `getDocument()` to open the PDF bytes.
2. `getPage(pageNumber)` to inspect each page.
3. `getTextContent()` to receive text items in the order exposed by PDF.js.
4. `page.cleanup()` and `loadingTask.destroy()` to release resources.

The dependency is pinned to `pdfjs-dist@6.5.438`. PDF.js 6 requires Node.js 22.13 or newer, so the repository's minimum Node version is aligned with that requirement. The optional native canvas dependency is deliberately skipped because this adapter does not render pages.

## 4. Why preserve pages, blocks, and reading order?

A flattened string is not enough for Roviq's later ATS analysis.

The parser preserves:
- Page boundaries, dimensions, and page count.
- Text blocks with source page and stable per-page identifiers.
- The sequence returned by PDF.js as observed reading order.
- Optional bounding boxes from text transforms.
- Warnings for pages with no text or very low text density.

The adapter preserves the PDF.js text and block sequence unchanged as the raw evidence. It also exposes a separate, versioned reconstruction view. The reconstruction groups nearby text items into visual lines, orders lines top-to-bottom, and orders fragments within a line left-to-right. Every reconstructed line retains the IDs of its source blocks. This is a deterministic layout heuristic, not semantic understanding: it does not infer headings, skills, or resume sections. Pages that appear multi-column or contain blocks without usable coordinates receive a `READING_ORDER_UNCERTAIN` warning. The raw source sequence remains available for comparison.

## 5. Security and resource limits

The parser:
- Checks for a PDF signature before invoking PDF.js.
- Enforces configurable byte and page limits (defaults: 20 MiB and 50 pages).
- Uses only PDF.js document/page/text extraction APIs; it does not load a PDF viewer scripting or action-execution layer.
- Copies the input byte array so PDF.js cannot transfer ownership of the caller's buffer.
- Does not accept a password from the user or attempt to bypass PDF encryption.
- Maps encrypted, malformed, unsupported, oversized, and empty-text inputs to stable error codes.
- Cleans up PDF.js page and loading-task resources in success and failure paths.

The signature check is only an early format check. It is not a malware scanner or a substitute for upload-layer validation. The future API intake must independently enforce file size, ownership, MIME/signature checks, rate limits, and storage policy.

## 6. Text extraction limitations

PDF.js exposes text objects and their transforms, not a semantic resume model. The adapter deliberately labels raw extracted items as `paragraph`; it does not guess heading or section types. Reconstruction is limited to geometry-based visual lines and must not be mistaken for section recognition.

The raw text order is the order reported by PDF.js. The additional reconstructed view is a top-to-bottom/left-to-right heuristic. Some PDFs encode columns, tables, headers, footers, and visual reading order in ways that cannot be reconstructed perfectly. Roviq exposes uncertainty warnings and retains source-block references so later review can compare the two representations. It does not silently replace or discard raw extraction.

Scanned/image-only PDFs have no selectable text. OCR remains out of scope for V1; these documents return `NO_EXTRACTABLE_TEXT`.

## 7. Error model

`DocumentParserError` exposes a stable `code` separately from its message. The API can map codes to safe HTTP responses without parsing message strings.

Do not return stack traces, raw parser internals, or document contents to users. Log only safe diagnostic metadata; never log resume text or personal information.

## 8. Tests and commands

The package uses Node's built-in `node:test` runner. PDF fixtures are stored as base64 text so reviewers can inspect their source and Git can diff them.

Run:

```bash
pnpm --filter @roviq/document-parser lint
pnpm --filter @roviq/document-parser typecheck
pnpm --filter @roviq/document-parser test
pnpm check
```

The tests cover selectable text, page dimensions, raw reading order, geometry, text-fragment joining, line reconstruction, source provenance, suspected columns, malformed files, unsupported signatures, file/page limits, and PDFs without selectable text. They do not prove extraction quality across every PDF producer or resume layout; that requires a broader, consent-safe fixture corpus.

### 8.1 Running a local manual PDF test

The automated package tests use small, committed fixtures. During development, you may also want to run the parser against a larger PDF locally, such as a resume template or a redacted sample.

For the manual test used during M1.2.1 validation, the local files were:
- Input PDF: `packages/document-parser/test/fixtures/real-resume.pdf`
- Temporary TypeScript test: `packages/document-parser/test/manual-real-pdf.test.ts`

These are local test inputs, not part of the committed automated fixture suite. Do not commit a real person's resume or personal information to the repository. Keep test documents redacted and locally stored.

Run the two commands from the repository root:

```powershell
pnpm --filter @roviq/document-parser exec tsc -p tsconfig.test.json
node packages/document-parser/dist/test/manual-real-pdf.test.js
```

**Command 1 — compile the test TypeScript**

- `pnpm` runs a command in the monorepo.
- `--filter @roviq/document-parser` selects the parser workspace package.
- `exec` runs the following executable in that package's context.
- `tsc` is the TypeScript compiler.
- `-p tsconfig.test.json` tells TypeScript to use the test TypeScript configuration.

This checks and compiles the TypeScript test files into JavaScript under the configured output directory (currently `dist/`). It does not execute the test.

**Command 2 — execute the compiled test**

- `node` starts the Node.js JavaScript runtime.
- The path points to the JavaScript file emitted by the first command.

Node executes the compiled manual test. The test reads the local PDF, invokes the PDF parser, and prints the raw extraction and reconstructed lines. If the TypeScript source changes, rerun command 1 before command 2; otherwise Node may execute stale JavaScript from the previous compilation.

**Why are there two commands?** TypeScript source is not what this Node command executes. The compiler turns the test's `.ts` source into `.js`; Node then runs that generated JavaScript.

The manual test is intentionally separate from `pnpm --filter @roviq/document-parser test`. The package test script runs the committed automated suite; it does not include this temporary manual test or a developer's personal PDF.

## 9. What is not implemented yet?

- End-to-end DOCX parsing and registry integration (M1.3); the bounded package-reader foundation is being added in PR #17.
- Resume normalization into the versioned schema (M1.4).
- HTTP upload, private storage, ownership checks, and cleanup (M1.5).
- Extraction review and correction UI (M1.6).
- OCR, scanned-document support, or AI/LLM processing.

## 10. Learning sequence

1. Read `types.ts` and distinguish source bytes from extracted evidence.
2. Read `pdf-parser.ts` and trace the PDF.js lifecycle: document → page → text content → cleanup.
3. Inspect a `TextItem`: its string, transform, dimensions, and line-ending hint.
4. Read `text-reconstruction.ts` and trace how geometry groups raw items into lines.
5. Follow `sourceBlockIds` from a reconstructed line back to the original evidence.
6. Read `text-reconstruction.test.ts` and understand why multi-column layouts are flagged instead of guessed.
7. Read `errors.ts` and understand why stable codes are safer than message matching.
8. Run the package commands and inspect the generated, ignored `dist/` output.
9. Run the local manual PDF workflow when investigating a real-world PDF edge case; keep personal documents out of Git.
