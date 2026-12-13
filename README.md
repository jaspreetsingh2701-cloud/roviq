# Roviq

**Resumes, refined.**

Roviq is a resume intelligence platform for building, analysing, and improving ATS-friendly resumes.

## Product Principles
- No LLMs, AI models, or external AI APIs.
- Deterministic, explainable parsing and evaluation.
- Separate ATS compatibility, job match, and content quality scores.
- Evidence-based recommendations; never invent candidate experience.
- No universal ATS compatibility or interview guarantees.
- PDF and DOCX support in V1; scanned PDFs and OCR are out of scope.

## V1 Decisions
- Weighted, versioned scoring with stricter ATS checks and simulated Points Impact suggestions.
- Master resume with independent job-specific variants and immutable versions.
- Curated, version-controlled synonym dictionaries; related skills are not equivalent matches.
- Supabase private Storage for files; PostgreSQL for structured data.
- User-controlled file retention and separate document/resume deletion.
- Supabase Auth, Vercel frontend hosting, and Render API hosting.

## Product Documents
| Document | Purpose |
|---|---|
| [FEATURES](FEATURES.md) | Product capabilities |
| [STRATEGY](STRATEGY.md) | Positioning and principles |
| [JOURNEY](JOURNEY.md) | User flows |
| [DIFFERENTIATORS](DIFFERENTIATORS.md) | Product differentiators |
| [TECHNOLOGY_STACK](TECHNOLOGY_STACK.md) | Technologies |
| [ARCHITECTURE](ARCHITECTURE.md) | System modules and data flow |
| [SCHEMA](SCHEMA.md) | Core data model |
| [EVALUATION_ENGINES](EVALUATION_ENGINES.md) | Parsing, analysis, matching, and scoring |
| [TECHNICAL_CHECKS](TECHNICAL_CHECKS.md) | Engineering checklist |
| [DEVELOPMENT_ROADMAP](DEVELOPMENT_ROADMAP.md) | Delivery phases |
| [TESTING_STRATEGY](TESTING_STRATEGY.md) | Quality strategy |

## Status
V1 product and technical decisions are documented. Detailed thresholds and scoring weights will be calibrated against the test corpus before release.
