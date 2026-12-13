# Development Roadmap

Build the parsing and evaluation foundation before investing heavily in the visual editor.

| Phase | Scope | Exit Criteria |
|---|---|---|
| **M0 — Foundation** | Repo setup, shared types, linting, tests, CI, file validation | Clean baseline and working pipelines |
| **M1 — Parsing** | PDF/DOCX upload, extraction, normalized resume schema, correction UI | Core fields extracted and user-correctable |
| **M2 — ATS Analysis** | Layout checks, ATS X-Ray, findings, compatibility score | Reproducible report with evidence |
| **M3 — Builder** | Structured editor, templates, preview, PDF/DOCX export | Round-trip content checks pass |
| **M4 — Job Matching** | JD parser, requirement taxonomy, evidence-based match report | Matched/missing requirements are explainable |
| **M5 — Improvement** | Content checks, repair mode, versions, before/after comparison | Changes are reversible and re-analysable |
| **M6 — Differentiators** | Regression suite, truth/evidence checks, privacy scanner, template certification | Quality gates run against supported fixtures |

## Delivery Rules

- Ship one phase in small, reviewable pull requests.
- Keep CI green before starting the next phase.
- Add tests with each engine rule and parser capability.
- Do not claim a phase is complete until its exit criteria pass.
