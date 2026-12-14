# M1.4 — Resume Normalization

**Status:** Foundation in progress  
**Package:** `@roviq/resume-schema`

## Current behavior

`normalizeResume` converts source-backed parser blocks into a validated, editable resume draft.

- Extracts likely name, email, phone, summary, skills, and HTTP(S) links.
- Recognizes common section headings and stops section capture at the next recognized heading.
- Returns per-field confidence, warnings, and unassigned source blocks.
- Leaves experience, education, certifications, and projects unstructured until dedicated mappers are implemented.

## Accuracy rules

- This is deterministic parsing, not an AI-generated rewrite.
- A missing field stays empty; the normalizer does not invent dates, employers, qualifications, or achievements.
- Unsupported content remains in `unassignedBlocks` so it can be reviewed rather than silently discarded.
- Name and section detection are heuristics. Confidence and warnings must be shown in the review UI.
- Physical page coordinates and source evidence remain owned by the document parser.

## Example

```ts
import { normalizeResume } from '@roviq/resume-schema';

const result = normalizeResume({
  fileName: 'resume.pdf',
  blocks: parsed.pages.flatMap((page) => page.blocks),
});

// result.resume is validated against RESUME_SCHEMA_VERSION.
// result.confidence and result.unassignedBlocks guide human review.
```

## Next slices

1. Add evidence-backed experience and education mappers.
2. Add fixtures for varied resume layouts and ambiguous headings.
3. Add round-trip validation and schema-version compatibility tests.
4. Connect normalization to the upload/review flow.
