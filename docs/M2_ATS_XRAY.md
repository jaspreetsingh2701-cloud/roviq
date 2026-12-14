# M2.2 — ATS X-Ray

## Goal

Show what the PDF/DOCX parser can verify about document structure and extraction quality. This report is separate from the M2.1 content-readiness score.

## Diagnostic contract

Each diagnostic has a stable ID, status, severity, explanation, source evidence and a practical review action.

| Status | Meaning |
|---|---|
| **Pass** | The available parser evidence did not trigger this check. It is not a guarantee of ATS compatibility. |
| **Warning** | The parser observed a structure or extraction condition worth reviewing. |
| **Unknown** | The current parser does not expose enough evidence to make a reliable assessment. |
| **Not assessed** | A check is intentionally outside the current implementation. |

## Checks in v1

- **Reading order:** PDF geometry reconstruction confidence; DOCX source sequence is retained, but visual order remains unknown.
- **Columns:** PDF geometry heuristic; DOCX column layout remains unknown.
- **Tables:** DOCX OOXML table structures are counted. A table triggers a review prompt, not an incompatibility verdict. PDF table detection is unknown.
- **Headers and footers:** separate DOCX header/footer package parts are detected. PDF header/footer semantics are not available.
- **Extraction quality:** parser warnings for sparse/missing text, uncertain order, unsupported elements and semantic reconciliation.
- **Repeated text:** repeated extracted fragments are surfaced for review; repeated page headers may be intentional.

## Guardrails and limitations

- No employer-specific ATS result or hiring outcome is predicted.
- PDF column detection is heuristic and can produce false positives or false negatives.
- DOCX physical pagination, visual reading order and column layout are not inferred from source order.
- A detected table, header or footer is not automatically incompatible with ATS software.
- Scanned/image-only PDFs remain unsupported; OCR is not performed.
- The report does not modify the original document or extracted resume.

## Implementation

`@roviq/document-parser` exports `analyzeAtsXray(parsedDocument)`. The parse API returns the report, and the upload workspace displays its diagnostics and limitations. The report is also retained with the saved resume review payload.

## Next increments

1. Add rendered-document fixtures to compare parser order with actual visual order.
2. Improve PDF multi-column fixtures and measure heuristic false positives/negatives.
3. Add richer DOCX section and layout metadata only when it can be traced to OOXML evidence.
4. Integrate the independent M2.1 content-readiness report into the review workspace.
