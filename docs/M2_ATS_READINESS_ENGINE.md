# M2.1 — ATS Readiness Engine

## Goal

Provide a reproducible, evidence-backed assessment of resume content before adding job-description matching or layout analysis.

## Score contract

- Score range: 0–100.
- Analysis version: `1.0.0`.
- The score is deterministic for the same resume input and rule version.
- Each finding includes a stable code, category, severity, point impact, explanation, recommendation and evidence paths.
- Dimension scores explain where points were earned.
- The engine never edits the source resume or invents missing information.

## Initial rubric

| Dimension | Weight | Checks |
|---|---:|---|
| Contact details | 15 | Name, valid email, reachable phone, location |
| Professional summary | 10 | Present and sufficiently descriptive |
| Skills | 15 | Minimum coverage and breadth without duplicates |
| Work experience | 35 | Entries, role/employer context, dates, descriptive detail, measurable outcomes |
| Education | 10 | Entry and qualification/institution context |
| Supporting sections | 10 | Projects and certifications |
| Content quality | 5 | Placeholder text and duplicate skills |
| **Total** | **100** | |

The rubric is a first baseline, not a universal hiring standard. Some roles and career stages will not need every section. Future iterations should support role/experience-aware weights and calibrate thresholds against a representative, consented fixture set.

## Scope and limitations

This version scores content completeness and evidence signals only. It does not:
- Predict an employer's ATS ranking or hiring outcome.
- Compare a resume with a job description or claim keyword match.
- Inspect visual layout, columns, tables, fonts, headers, footers or reading order.
- Recommend adding skills or achievements that are not supported by the candidate's experience.

The UI should call this an **ATS Readiness** or **Content Readiness** score, not an ATS pass/fail result.

## Package

`@roviq/ats-engine` exports `analyzeResume(resume)`. It is a pure function with no network, database, model or browser dependency.

## Next increments

1. Add parser/layout diagnostics to an ATS X-Ray report.
2. Build job-description parsing and evidence-backed keyword matching as a separate analysis dimension.
3. Add Points Impact simulation so users can preview the effect of truthful edits.
4. Calibrate the rubric with anonymized, consented fixtures and regression tests.
