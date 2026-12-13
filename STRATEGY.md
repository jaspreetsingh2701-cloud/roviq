# Product Strategy

## Positioning
**Roviq — Resume Intelligence.** Help people create, understand, and improve resumes using transparent, explainable checks.

**Tagline:** Resumes, refined.

## Product Principles
1. No LLMs, AI models, or external AI APIs.
2. Evidence before scores; every finding explains what was checked.
3. ATS compatibility, job match, and content quality remain independent.
4. Improvements must preserve truth; never invent candidate experience.
5. Privacy by design, with clear retention and deletion controls.
6. No guarantees about specific ATS products or interview outcomes.

## V1 Product Decisions
- Accept selectable-text PDF and DOCX only; no scanned PDF/OCR, legacy DOC, or image imports.
- Use weighted, deterministic, versioned scoring. ATS checks are intentionally strict and evidence-based.
- Show Points Impact suggestions using simulated re-analysis, not fixed reward promises.
- Use a master resume with independent job-specific variants and immutable version history.
- Match using curated, version-controlled canonical terms, aliases, and contextual rules. Related skills are not synonyms.
- Store files in private Supabase Storage and structured data in PostgreSQL.
- Let users control retention; support deleting source documents separately from resume data.
- Use Supabase Auth, Vercel for the web app, and Render for the API.

## Success Measures
- Accurate extraction of supported PDF/DOCX content.
- Useful findings with low false-positive rates.
- Reproducible scores and explainable score changes.
- Users can understand, review, and apply suggested fixes.
- Exported documents preserve content and reading order.
