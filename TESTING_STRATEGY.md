# Testing Strategy

Roviq's trust depends on measurable extraction and evaluation quality. Build a controlled test corpus before treating scores as reliable.

## Resume Test Corpus

Create **100–200 synthetic resumes** with known ground-truth data.

Include:
- Single-column and multi-column layouts.
- Tables, text boxes, headers, and footers.
- Icons, images, logos, and scanned pages.
- Different fonts, bullets, symbols, and page counts.
- Varied section orders, date formats, and long text.

Do not use real candidate documents without explicit permission and appropriate privacy controls.

## What to Measure

| Area | Measurement |
|---|---|
| Field extraction | Precision, recall, and field-level accuracy |
| Reading order | Correct sequence of sections and content blocks |
| Layout risk | Precision and recall of detected risk patterns |
| JD matching | Precision/recall for required and preferred criteria |
| Content rules | False-positive rate and reviewer usefulness |
| Export | Content preservation and layout regression rate |

## Test Levels

- **Unit:** Individual parser utilities, rules, scoring, and normalization.
- **Integration:** PDF/DOCX parsing through the complete evaluation pipeline.
- **Golden fixtures:** Compare parser output against expected structured JSON.
- **Regression:** Re-run the corpus after parser, rule, or template changes.
- **End-to-end:** Upload, correct, analyse, repair, compare, and export.

## Quality Gates

- Same input and rule-set version must produce the same result.
- Every warning must be traceable to a rule and evidence.
- Track false positives as carefully as missed issues.
- Compare independent extraction tools where useful; no single parser represents every ATS.
- Publish supported test coverage and known limitations. Never turn internal test results into a universal ATS guarantee.
