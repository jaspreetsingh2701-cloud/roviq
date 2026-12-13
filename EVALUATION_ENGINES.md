# Evaluation Engines

Roviq uses separate deterministic engines. Each engine returns findings and evidence; the scoring layer aggregates results without hiding the underlying checks.

## 1. Document Parsing Engine

Extract contact details, sections, skills, roles, employers, dates, education, projects, and certifications from PDF/DOCX.

**Output:** Normalized resume data, source locations, extraction warnings, and field-level confidence.

## 2. ATS Compatibility Engine

Inspect text availability, reading order, section structure, columns, tables, text boxes, headers/footers, fonts, symbols, and image-dependent content.

**Output:** Parsing-risk findings tied to pages or document regions.

## 3. Job Match Engine

Parse a job description into required and preferred qualifications. Match resume evidence using exact terms, curated synonyms, and contextual rules.

**Output:** Matched, partially matched, and not-found requirements with supporting resume evidence.

## 4. Content Quality Engine

Check action verbs, generic phrases, repetition, sentence length, spelling patterns, and missing outcome details.

**Output:** Specific, editable suggestions. Do not generate or fabricate achievements.

## 5. Scoring Engine

Keep three independent scores:

- **ATS Compatibility:** Document structure and extraction reliability.
- **Job Match:** Evidence coverage against one job description.
- **Content Quality:** Clarity, specificity, and consistency of resume content.

Scores are Roviq heuristics, not official ATS scores. Publish the factors and weights used by each rule-set version.

## Shared Finding Contract

Every engine returns a consistent finding structure: rule ID, severity, description, evidence, document location, recommendation, and rule-set version.
