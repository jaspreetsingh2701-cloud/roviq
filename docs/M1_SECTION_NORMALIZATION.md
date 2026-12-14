# Resume Section Normalization

PR #27 extends normalization to experience, education, certifications, and projects.

## Mapping approach

- Recognizes the existing resume section headings.
- Produces conservative candidates from common separators, date ranges, labels, and links.
- Attaches original section text and source block IDs to each mapped record.
- Marks section mappings as low confidence and emits a review warning.
- Keeps content outside recognized sections in `unassignedBlocks`; it does not invent missing dates, employers, degrees, or achievements.

## Known limitations

This is a first-pass heuristic, not a final resume parser. Multi-column layouts, multiple roles grouped under one employer, complex education formats, and nested project details may need manual correction. The review UI must show source evidence beside each candidate before a user confirms it.

## Validation

Run workspace lint, typecheck, tests, and build checks. PDF and DOCX parser fixtures validate extraction; broader section-specific normalization fixtures remain follow-up work.
