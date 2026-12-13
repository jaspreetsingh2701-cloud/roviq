# Development Roadmap

Build the parsing and evaluation foundation before investing heavily in the visual editor.

| Phase | Scope | Exit Criteria |
|---|---|---|
| **M0 — Foundation** | pnpm/Turborepo monorepo, Next.js web, NestJS API, shared resume schema, environment templates, lint/tests/CI, baseline security | Clean install, web and API run locally, health endpoint and shared schema work, quality pipeline passes |
| **M1 — Parsing** | PDF/DOCX upload, private storage, extraction, normalized schema, correction UI | Supported files parse accurately and can be corrected |
| **M2 — ATS Analysis** | Strict layout checks, ATS X-Ray, findings, weighted compatibility score, Points Impact simulation | Reproducible report with evidence and calibrated rules |
| **M3 — Builder** | Master resume, variants, immutable versions, templates, preview, PDF/DOCX export | Version history and round-trip content checks pass |
| **M4 — Job Matching** | JD parser, curated synonym dictionary, evidence-based match report | Matches are explainable and false positives are measured |
| **M5 — Improvement** | Content checks, reviewable repair mode, comparisons, re-analysis | Changes are reversible and impact is recalculated |
| **M6 — Differentiators** | Regression suite, truth/evidence checks, privacy scanner, template testing | Quality gates run against supported fixtures |

## Delivery Rules
- Ship small, reviewable pull requests.
- Keep CI green before starting the next phase.
- Add tests with each parser capability and evaluation rule.
- No OCR or scanned-document support in V1.
- Do not claim a phase is complete until its exit criteria pass.
