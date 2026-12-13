# Roviq — Features

Roviq helps users create, analyse, and improve ATS-friendly resumes using deterministic, explainable software.

## V1 Features
| Feature | Description |
|---|---|
| Resume Upload | PDF (selectable text) and DOCX only. Scanned PDFs, legacy DOC, and image uploads are not supported in V1. |
| Resume Parsing | Extract contact details, skills, experience, education, projects, and certifications. |
| ATS Compatibility | Strict, evidence-based checks for extraction reliability, reading order, sections, layout, contact accessibility, and encoding. |
| ATS X-Ray | Compare the source document with extracted text and structured data. |
| Three Independent Scores | ATS Compatibility, Job Match, and Content Quality; never combine into one universal score. |
| Resume Builder | Create and edit structured resumes using templates. |
| Job Description Analysis | Extract required and preferred qualifications. |
| Job Match | Exact, curated-alias, and validated contextual matching with resume evidence. |
| Content Quality | Check clarity, specificity, repetition, action verbs, and missing outcome details. |
| Points Impact | Show estimated score changes by simulating a proposed fix and rerunning affected rules. |
| Resume Repair | Review, preview, accept, or reject suggested changes. |
| Master Resume and Variants | Maintain a master resume and independent job-specific variants. |
| Version History | Immutable snapshots, comparisons, and re-analysis. |
| PDF/DOCX Export | Generate documents from structured resume data. |

## Scoring Principles
- Use weighted, deterministic, versioned rules.
- ATS scoring is deliberately strict but must not penalise harmless layout choices automatically.
- Every score must be traceable to checks and evidence.
- Suggestions show estimated, not guaranteed, point improvements.
- Recalculate combined impact to avoid double-counting overlapping findings.
- Missing and unextractable information are distinct states.

## Trust and Scope
- No LLMs, AI models, or external AI APIs.
- Never invent skills, qualifications, metrics, or achievements.
- Related technologies are not equivalent skills.
- No universal ATS compatibility or interview guarantees.
- OCR and scanned-document analysis are deferred beyond V1.
