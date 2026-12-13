# Testing Strategy

Roviq's trust depends on measurable extraction and evaluation quality. Build a controlled corpus before treating scores as reliable.

## Resume Test Corpus
Create **100–200 synthetic resumes** with ground-truth data.

Include:
- Selectable-text PDF and DOCX.
- Single- and multi-column layouts, tables, text boxes, headers, and footers.
- Fonts, bullets, symbols, page counts, and varied section orders.
- Malformed, encrypted, oversized, and image-only/scanned PDFs as rejection fixtures.

Do not use real candidate documents without explicit permission and privacy controls.

## What to Measure
| Area | Measurement |
|---|---|
| Field extraction | Precision, recall, and field-level accuracy |
| Reading order | Correct sequence of sections and content blocks |
| ATS risk | Precision/recall and severity calibration |
| JD matching | Precision/recall for required and preferred criteria |
| Content rules | False-positive rate and reviewer usefulness |
| Scoring | Determinism, rule attribution, weight calibration, and no double-counting |
| Points Impact | Predicted versus actual score change after applying a fix |
| Export | Content preservation and layout regression |

## Test Levels
- **Unit:** Parser utilities, dictionary normalization, matching rules, scoring, and impact simulation.
- **Integration:** PDF/DOCX parsing through the evaluation pipeline and storage lifecycle.
- **Golden fixtures:** Compare parser output against expected structured JSON.
- **Regression:** Re-run corpus after parser, dictionary, scoring, or template changes.
- **End-to-end:** Authentication, upload, correction, analysis, repair, version comparison, deletion, and export.

## Quality Gates
- Same input and ruleset/dictionary version must produce the same result.
- Every finding and score change must be traceable to rules and evidence.
- Track false positives as carefully as missed issues.
- Test that related skills never count as equivalent aliases.
- Test deletion of source documents separately from full resume deletion.
- No single parser represents every ATS; publish supported coverage and limitations.
