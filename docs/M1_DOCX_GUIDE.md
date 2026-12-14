# M1.3 — DOCX Parser Guide

**Status:** M1.3.1–M1.3.4 complete (PR #23 merged); M1.3.5 shared parser adapter and registry integration in progress  
**Package:** `@roviq/document-parser`  
**Milestone:** M1 — Resume Parsing

This guide records the DOCX extraction design, implementation boundaries, and learning path. It is a companion to the parser code and an explicit contract for the remaining work.

## 1. Why DOCX needs a different extraction strategy

A `.docx` file is an Open XML package: a ZIP archive containing XML parts and related resources. The main body is usually in `word/document.xml`; supporting parts describe styles, numbering, hyperlinks, headers, footers, and relationships.

Unlike PDF, DOCX contains semantic structure such as paragraphs, styles, list numbering, and table rows/cells. We should use that structure instead of trying to infer all layout from visual coordinates.

## 2. Chosen approach: semantic conversion plus source inspection

Use a hybrid strategy:

- **Mammoth** converts DOCX into clean semantic HTML. Its output is useful for interpreting heading styles, lists, paragraphs, and tables without reproducing Word's visual styling.
- **ZIP/OOXML inspection** reads the original package parts and retains evidence that a simplified HTML conversion may omit, including paragraph/run boundaries, style identifiers, numbering references, table structure, and relationships.
- **Roviq mapping** converts those inputs into the existing `ParsedDocument` and `ExtractedTextBlock` contract.

Mammoth deliberately ignores much of the original visual styling and warns that complex documents may not convert perfectly. Therefore, its HTML must not become the only source of truth. Preserve raw OOXML evidence and conversion messages so unsupported or ambiguous constructs remain visible.

The implementation should keep package-specific code behind `DocxDocumentParser`. Applications should continue to depend on the shared `DocumentParser` contract, not on Mammoth or OOXML library APIs.

### Current dependency status

| Package | Version | Status | Responsibility |
|---|---:|---|---|
| [jszip](https://www.npmjs.com/package/jszip) | 3.10.2 | Installed in M1.3.1 | Reads the DOCX ZIP package in memory. |
| [fast-xml-parser](https://www.npmjs.com/package/fast-xml-parser) | 5.12.1 | Installed in M1.3.1 | Validates and parses OOXML parts with bounded nesting and entity processing disabled. |
| [mammoth](https://www.npmjs.com/package/mammoth) | 1.13.1 | Installed for M1.3.3b | Converts DOCX content into semantic HTML and plain text for reconciliation with raw OOXML. |

The installed versions above are pinned in `packages/document-parser/package.json` and `pnpm-lock.yaml`. Mammoth is isolated behind `DocxMammothConverter`; applications do not need to depend on its API.

## 3. Expected package parts

| OOXML part | Why inspect it |
|---|---|
| `word/document.xml` | Main body paragraphs, runs, tables, and their document order. |
| `word/styles.xml` | Style IDs and semantic paragraph/run styles. |
| `word/numbering.xml` | List and numbering definitions needed to identify list items. |
| `word/_rels/document.xml.rels` | Relationship targets, including hyperlinks. |
| `word/header*.xml` / `word/footer*.xml` | Repeated header/footer text; keep separate from body flow. |

Not every DOCX contains every optional part. Missing optional parts should not automatically invalidate an otherwise readable document.

## 4. Mapping into the shared parser contract

DOCX has no reliable page geometry in this extraction layer. Do not invent page numbers, coordinates, or visual reading order.

Proposed mapping:

| DOCX structure | Roviq representation |
|---|---|
| Paragraph with a recognised heading style | `ExtractedTextBlock.kind = 'heading'` |
| Ordinary paragraph | `paragraph` |
| Numbered or bulleted paragraph | `list-item` |
| Text inside a table cell | `table-cell` |
| Header/footer content | `header` / `footer`, with source-part provenance |
| Unsupported or unclassified content | `unknown` plus a warning where content was skipped |

Each block should have a stable ID, monotonically increasing observed reading order, and provenance identifying its OOXML part and source element. The current shared type does not yet model source-part provenance; add the smallest backward-compatible optional metadata field when the implementation demonstrates the exact need.

The parser's `text` is a readable body-oriented text projection. It must not silently flatten a table in a way that loses cell boundaries from the `blocks` collection.

## 5. Reading order and reconstruction

For the main document body, preserve XML element order. For a table, preserve row order and cell order, and retain the table-cell boundary in each block. Do not claim this is guaranteed visual reading order in every Word layout.

Headers and footers are separate document parts and should not be interleaved into the body sequence. Their presence can be represented separately and reported as extracted content. Floating text boxes, drawing-layer content, embedded objects, and complex layout constructs may not be fully supported in the first implementation; report them as unsupported/uncertain rather than silently pretending they were read.

## 6. Security and input validation

A DOCX is an untrusted ZIP/XML input. The parser should:

- Require a non-empty byte array and enforce a configurable input-size limit before unpacking.
- Verify ZIP/package readability and require `[Content_Types].xml` plus `word/document.xml`.
- Reject encrypted, malformed, or unsupported packages with stable `DocumentParserError` codes.
- Bound the number of ZIP entries and the total uncompressed XML bytes to reduce ZIP-bomb/resource-exhaustion risk.
- Avoid extracting files to disk; read required package entries in memory.
- Disable or reject DTD/external entity processing; never resolve external relationships or fetch remote resources.
- Bound XML nesting and parser work.
- Never execute macros, embedded objects, external links, or document actions.
- Keep raw document text and personal information out of logs and error messages.

ZIP path sanitisation alone is not enough: the parser should read known package paths and enforce decompressed-size limits before parsing XML.

## 7. V1 scope and explicit limitations

In scope:
- Standard `.docx` files with a readable main document part.
- Paragraphs, heading styles, basic numbered/bulleted lists, tables, and basic hyperlinks.
- Stable block IDs and observed document order.
- Parser warnings and source provenance.
- Local fixtures and deterministic tests.

Out of scope:
- Legacy `.doc`, macro-enabled `.docm`, password-protected/encrypted documents.
- OCR or image-to-text extraction.
- Full Word page-layout rendering or pixel-perfect layout reconstruction.
- Guaranteed extraction of floating text boxes, SmartArt, charts, embedded objects, or every field type.
- Executing or following external relationships.

## 8. M1.3.2 — Structure extraction

`DocxStructureExtractor` consumes the validated `DocxPackage` returned by `DocxPackageReader`. It does not read ZIP files itself and does not convert content into the final shared resume schema.

The current structure output preserves:
- Body paragraphs and tables in their observed XML child order.
- Paragraph text and individual run text, including tabs and line breaks.
- Paragraph style IDs/names and heading classification when the style definition identifies a heading.
- Numbering ID, level, format, and level text when the numbering definitions are available.
- Table row/cell boundaries, including multiple paragraphs and nested tables inside cells.
- Hyperlink relationship IDs, targets, target mode, and visible link text. External targets are recorded only; they are never fetched.
- Source part, source element path, deterministic IDs for the current parse, and a monotonically increasing observed reading-order index.

The extractor intentionally does not assign page numbers or coordinates to DOCX content. It also does not claim that XML order always equals visual order in complex Word layouts. Headers/footers, floating text boxes, drawing-layer text, and full semantic HTML reconciliation remain outside this milestone.

Run the focused tests with:

```bash
pnpm --filter @roviq/document-parser test
```

The fixture is generated in the test from a small OOXML package, so no personal resume content is committed.

## 9. M1.3.3a — Source-backed semantic projection

`DocxSemanticMapper` projects the extracted OOXML tree into semantic paragraph and table blocks. It preserves paragraph classification (heading, paragraph, list item), table row/cell boundaries, source paths, IDs, reading order, numbering metadata, and hyperlink metadata. It is a deterministic projection; it does not call Mammoth, infer page geometry, or mutate source evidence.

Run the focused tests with:

```bash
pnpm --filter @roviq/document-parser test
```

## 10. M1.3.3b — Mammoth conversion and reconciliation

`DocxMammothConverter` produces semantic HTML and a plain-text interpretation with Mammoth, then compares normalized Mammoth text with paragraphs extracted from OOXML. The result reports `matched`, `mismatch`, or `no-text` and retains Mammoth conversion messages. A mismatch is diagnostic only: the OOXML structure is not rewritten or replaced.

The converter enforces a configurable input-byte limit and wraps conversion failures in `DocumentParserError`. It does not fetch external relationships. The returned HTML is untrusted data and must be sanitized before any application renders it; do not inject it directly into the DOM.

The generated test fixture verifies semantic HTML, matching and mismatching text, and input validation. Run `pnpm --filter @roviq/document-parser test`.

## 11. M1.3.4 — Edge-case and malformed-input coverage

The generated fixtures in `test/docx-edge-cases.test.ts` cover invalid UTF-8 in optional XML, malformed relationship XML, nested tables within table cells, and preservation of tabs and line breaks. These tests complement the package-reader tests for invalid ZIP/XML, prohibited DTD/entity declarations, missing required parts, archive/entry/expansion/XML-part limits, and the structure-extractor tests for headings, lists, hyperlinks, tables, and source order.

Run the focused suite with:

```bash
pnpm --filter @roviq/document-parser test
```

## 11. M1.3.4 — Resume-style fixture coverage

`test/docx-resume-fixtures.test.ts` generates a synthetic resume DOCX in memory. It exercises heading styles, summary paragraphs, an experience table, bullet skills, hyperlink relationships, semantic projection, and Mammoth conversion. The fixture contains fictional content and no external document assets.

Run the focused suite with:

```bash
pnpm --filter @roviq/document-parser test
```

## 12. M1.3.5 — Shared parser adapter and registry integration

`DocxDocumentParser` composes the bounded package reader, OOXML structure extractor, semantic mapper, and Mammoth reconciliation behind the shared `DocumentParser` interface. It maps semantic paragraphs into `ExtractedTextBlock` values and retains source-part, element, table-cell context, and hyperlink evidence in optional block metadata. OOXML remains the source of truth; Mammoth mismatches and conversion messages become explicit parser warnings.

The shared contract currently requires page containers, but DOCX does not expose reliable physical pagination in this layer. The adapter therefore uses one logical document bucket (`pageNumber: 1`, `pageCount: 1`), not a claim that the Word document has one physical page. No coordinates or physical page boundaries are invented.

Register `PdfDocumentParser` and `DocxDocumentParser` in the same `DocumentParserRegistry` and verify both formats are available. Run `pnpm --filter @roviq/document-parser test` and `pnpm check`.

## 13. Planned implementation sequence

1. **M1.3.1 — DOCX package reader:** bounded ZIP intake, required-part validation, safe XML parsing, and typed errors. (Complete; PR #17.)
2. **M1.3.2 — Structure extraction:** paragraphs, runs, tables, styles, numbering, and relationship metadata in source order. (Complete; PR #19.)
3. **M1.3.3a — Semantic projection:** source-backed OOXML paragraph and table semantics mapped into stable semantic blocks. (Complete; PR #20.)
4. **M1.3.3b — Mammoth reconciliation:** conversion messages and HTML semantics compared with raw OOXML evidence.
5. **M1.3.4 — Fixtures and edge cases:** generated DOCX fixtures for headings, paragraphs, lists, tables, hyperlinks, nested tables, malformed packages, and resource limits.
6. **M1.3.5 — Registry integration:** register PDF and DOCX parsers together and verify format dispatch.

The dependency versions and lockfile must be updated together using pnpm; CI must continue to use the frozen lockfile. Do not hand-edit dependency resolution data.

## 10. Learning sequence

1. Understand DOCX as a ZIP package, not a single text file.
2. Inspect `[Content_Types].xml` and `word/document.xml`.
3. Learn the difference between a paragraph (`w:p`), run (`w:r`), text node (`w:t`), and table (`w:tbl`).
4. Trace styles through `w:pStyle` and `word/styles.xml`.
5. Trace numbered and bulleted paragraphs through `word/numbering.xml`.
6. Compare Mammoth's semantic HTML with the source OOXML.
7. Follow each extracted block's provenance and reading-order index.
8. Test malformed and resource-heavy packages as carefully as successful documents.

## 10. Reference documentation

- Mammoth README: https://github.com/mwilliamson/mammoth.js
- JSZip `loadAsync`: https://stuk.github.io/jszip/documentation/api_jszip/load_async.html
- fast-xml-parser: https://github.com/NaturalIntelligence/fast-xml-parser

These references describe third-party library behavior; Roviq's own parser contract and security limits remain authoritative.
