# M1.1 — Document Parser Foundation Guide

**Status:** Parser contracts and registry scaffold  
**Package:** `@roviq/document-parser`  
**Milestone:** M1 — Resume Parsing

This guide explains the parser boundary introduced in M1.1. It is a learning companion for the code; it does not claim that PDF or DOCX extraction is implemented yet.

## 1. Why a separate parser package?

Document extraction is a domain capability, not a controller responsibility.

Keeping it in `packages/document-parser` means:
- PDF and DOCX implementations can be developed and tested independently.
- NestJS coordinates the workflow without owning file-format logic.
- The web app and API can share the same parser contracts.
- A future parser library can be replaced without redesigning the API.

The package currently contains contracts, typed errors, a registry, and contract tests. It does not contain a PDF.js or DOCX adapter yet.

## 2. Package map

| File | Responsibility |
|---|---|
| `package.json` | Workspace package metadata and lint, typecheck, and test commands. |
| `tsconfig.json` | Strict TypeScript settings for source and test code. |
| `tsconfig.test.json` | Emits temporary JavaScript so Node's built-in test runner can execute TypeScript tests after compilation. |
| `src/types.ts` | Shared input, output, page, text-block, geometry, warning, and parser interfaces. |
| `src/errors.ts` | Stable error codes and the `DocumentParserError` class. |
| `src/registry.ts` | Registers one parser per supported format and routes parse requests. |
| `src/index.ts` | Public package exports; consumers import from one stable entry point. |
| `test/registry.test.ts` | Contract tests for registration, delegation, and error cases. |

## 3. The parser boundary

The main contract is `DocumentParser`:

- `format` declares which format the implementation handles.
- `name` and `version` identify the implementation for reproducibility.
- `parse(input)` accepts document bytes and returns a `ParsedDocument`.

The input carries:
- `data`: document bytes as a `Uint8Array`.
- `fileName`: original filename for display and metadata.
- `mimeType`: client-provided MIME metadata.

**Security note:** filename and MIME type are not proof of file type. Future intake code must inspect file signatures, enforce size/page/archive limits, and reject unsupported or malformed files before parsing. Parsers must not trust a file merely because its extension says PDF or DOCX.

## 4. Why preserve pages, blocks, and reading order?

A single flattened text string is not enough for Roviq.

The future ATS engine needs to inspect:
- Page boundaries and page count.
- Text blocks and their source page.
- Reading order as observed by the extraction library.
- Optional bounding boxes for layout and column analysis.
- Warnings when extraction is incomplete or ordering is uncertain.

The parser reports observations. It must not silently rearrange text to make a resume look better. Later analysis can evaluate extraction order and explain risks using this evidence.

## 5. Registry and format selection

`DocumentParserRegistry` receives the available parser implementations at application setup.

- `has(format)` checks whether an adapter is registered.
- `get(format)` returns the adapter or throws a typed error.
- `parse(format, input)` delegates to the adapter and verifies that its result reports the same format.

The registry accepts an explicit format. It does not infer trust from file extensions or MIME values. A future upload-validation layer will inspect bytes and choose the parser only after validating the document.

Only one parser per format is allowed in this initial registry. Duplicate registration is a wiring error, not a reason to silently pick one implementation.

## 6. Error model

`DocumentParserError` exposes a stable `code` separate from its human-readable message.

This allows the API to map known failures to safe client responses without parsing message strings. The current codes establish the vocabulary for missing adapters, duplicate registration, invalid/unsupported files, encrypted documents, limits, empty text, and parser failures.

Do not return stack traces, raw parser internals, or document contents to users. Log only safe diagnostic metadata; never log resume text or personal information.

## 7. Tests

The package uses Node's built-in `node:test` runner:
- No browser environment is required.
- No extra test framework is needed for these domain contracts.
- TypeScript tests are compiled into the ignored `dist/` directory before execution.

Run:

```bash
pnpm --filter @roviq/document-parser lint
pnpm --filter @roviq/document-parser typecheck
pnpm --filter @roviq/document-parser test
pnpm check
```

The current tests use a fake parser. They verify the registry contract, not real PDF/DOCX extraction. Real-document fixtures and adapter tests belong in the PDF and DOCX implementation PRs.

## 8. What is deliberately not implemented?

M1.1 does not:
- Parse PDF or DOCX bytes.
- Accept uploads through an HTTP endpoint.
- Store files in Supabase or another object store.
- Perform OCR or support scanned/image-only PDFs.
- Convert extracted text into the normalized resume schema.
- Guess sections, skills, employment history, or other resume facts.

These are separate steps so each boundary can be tested and explained.

## 9. Next implementation steps

1. **PDF adapter:** use PDF.js to extract selectable text, page metadata, text items, and coordinates.
2. **DOCX adapter:** inspect the OOXML package and preserve paragraphs, tables, and reading order.
3. **Normalization:** map parser output into the versioned resume schema with provenance and warnings.
4. **API integration:** add validated file intake and orchestration in NestJS.
5. **Storage and review:** add private source storage and the extraction correction experience.

## 10. Learning sequence

1. Read `types.ts` and identify the difference between input, raw extraction output, and warnings.
2. Read `errors.ts` and understand why stable codes are safer than message matching.
3. Trace `DocumentParserRegistry.parse()` in `registry.ts`.
4. Read `registry.test.ts` and connect each test to a contract guarantee.
5. Run the package commands, then inspect the generated `dist/` folder (it is build output and must not be committed).
