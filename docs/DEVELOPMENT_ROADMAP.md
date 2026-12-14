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
4. **M1.3 — DOCX extraction:** OOXML structure, paragraphs/tables, reading order, and real DOCX fixtures. **In progress.**
   - **M1.3.1:** bounded DOCX package reader and safe XML validation. **Complete (PR #17; CI passing).**
   - **M1.3.2:** paragraph, run, table, style, numbering, and relationship extraction. **Complete (PR #19 merged).**
   - **M1.3.3a:** source-backed semantic projection from OOXML structure. **Complete (M1.3.3a).**
   - **M1.3.3b:** Mammoth HTML conversion and reconciliation against source OOXML. **Complete (PR #22 merged; CI and local checks passed).**
   - **M1.3.4:** generated resume-style DOCX fixtures covering headings, summary text, experience tables, lists, hyperlinks, semantic mapping, and Mammoth conversion. **Complete (PR #23 merged; CI passing).**
   - **M1.3.5:** DOCX adapter, shared `ParsedDocument` mapping, source provenance, and PDF/DOCX registry dispatch. **Complete (PR #24 merged).**
5. **M1.4 — Resume normalization:** map extracted evidence into the versioned resume schema and validate partial extraction. **Foundation and first-pass section mappers delivered in PR #27; broader fixture coverage remains.**
6. **M1.5 — Upload and storage:** secure file intake, private source storage, ownership checks, and cleanup.
7. **M1.6 — Extraction review:** user correction, confirmation, and end-to-end upload-to-review tests.

The sequence separates raw extraction, text reconstruction, normalization, storage, and UI so each transformation can be validated with local fixtures before external infrastructure is introduced. An early UI vertical slice is being delivered in parallel: browser upload → server-side PDF/DOCX parsing → normalization preview. It does not persist files or resume drafts.

## Dependency and Security Maintenance

- **December 2026 — dependency remediation:** Next.js and Zod were upgraded, vulnerable transitive dependency paths were addressed with scoped pnpm overrides, and the full and production audits reported no known vulnerabilities. The workspace lint, typecheck, tests, and builds passed.
- **Ongoing:** run `pnpm audit` and `pnpm audit --prod` after dependency changes. CI blocks on the production audit; the full audit remains part of the dependency-update checklist. See [DEPENDENCY_AUDIT_GUIDE.md](./DEPENDENCY_AUDIT_GUIDE.md).

## Delivery Rules
- Ship small, reviewable pull requests.
- Keep CI green before starting the next phase.
- Add tests with each parser capability and evaluation rule.
- No OCR or scanned-document support in V1.
- Do not claim a phase is complete until its exit criteria pass.
