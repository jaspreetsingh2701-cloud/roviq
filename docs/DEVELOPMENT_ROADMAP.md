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

## M1 Delivery Sequence

1. **M1.1 — Parser foundation:** shared parser contracts, typed errors, format registry, and contract tests. **Complete.**
2. **M1.2 — PDF extraction:** selectable text, page metadata, raw reading order, coordinates, and PDF fixtures. **Complete.**
3. **M1.2.1 — PDF text reconstruction:** geometry-based line grouping, source-block provenance, and uncertainty warnings. **Complete (PR #14 merged).**
4. **M1.3 — DOCX extraction:** OOXML structure, paragraphs/tables, reading order, and real DOCX fixtures. **Complete.**
5. **M1.4 — Resume normalization:** map extracted evidence into the versioned resume schema and validate partial extraction. **First-pass section mapping delivered in PR #27; broader fixture coverage remains.**
6. **M1.5 — Authentication and persistence:** Supabase Auth token verification, ownership-aware resume CRUD, PostgreSQL persistence, and private Storage policies. **Complete (PR #28 merged).**
7. **M1.6 — Editable resume review:** authenticated upload, extraction, editable fields, confirmation, private file storage, and saved-resume lifecycle. **Complete (PR #29 merged).**
8. **M1.7 — Review quality:** section-specific editing controls, source-to-field highlighting, validation feedback, and broader extraction fixtures. **Complete (PR #36 merged).**

## M2 Delivery Sequence

1. **M2.1 — ATS readiness engine:** deterministic 100-point content rubric, dimension breakdown, actionable findings and evidence paths. **Complete (PR #30 merged).**
2. **M2.2 — ATS X-Ray:** parser/layout diagnostics for reading order, columns, tables, headers/footers and extraction confidence. **Complete (PR #31 merged).**
3. **M2.3 — Job-description match:** curated requirement extraction, weighted coverage and evidence-backed matched/partial/missing terms. **Complete (PR #32 merged).**
4. **M2.4 — Points Impact:** compare a user-edited draft with its starting version using the same deterministic rubric; show improved and regressed checks without auto-editing or saving. **Complete (PR #33 merged).**

## M3 Delivery Sequence

1. **M3.1 — Immutable version history:** create a snapshot on every save, list prior versions, and restore a prior snapshot as a new version. **Complete (PR #34 merged).**
2. **M3.2 — Master resume and variants:** separate the canonical profile from job-specific copies. **Complete (PR #35 merged).**
3. **M3.3 — Builder editing experience:** structured section editor and live preview. **Implementation in progress.**
4. **M3.4 — Templates and export:** ATS-friendly templates with PDF/DOCX round-trip checks. **Implementation in progress.**

## Dependency and Security Maintenance

- **December 2026 — dependency remediation:** Next.js and Zod were upgraded, vulnerable transitive dependency paths were addressed with scoped pnpm overrides, and the full and production audits reported no known vulnerabilities. The workspace lint, typecheck, tests, and builds passed.
- **Ongoing:** run `pnpm audit` and `pnpm audit --prod` after dependency changes. CI blocks on the production audit; the full audit remains part of the dependency-update checklist. See [DEPENDENCY_AUDIT_GUIDE.md](./DEPENDENCY_AUDIT_GUIDE.md).

## Delivery Rules

- Ship small, reviewable pull requests.
- Keep CI green before starting the next phase.
- Add tests with each parser capability and evaluation rule.
- No OCR or scanned-document support in V1.
- Do not claim a phase is complete until its exit criteria pass.
