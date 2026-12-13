# Evaluation Engines

Roviq uses deterministic, independent engines. Every result is explainable and tied to evidence and versioned rules.

## 1. Document Parsing Engine
V1 extracts PDF (selectable text) and DOCX. It returns normalized resume data, source locations, extraction warnings, and field-level confidence. Scanned PDFs, OCR, legacy DOC, and image imports are out of scope.

## 2. ATS Compatibility Engine
Evaluate:
- Text extraction reliability (30%)
- Reading order (25%)
- Section recognition (15%)
- Layout and structure (15%)
- Contact information accessibility (10%)
- Encoding and font compatibility (5%)

Use strict, risk-based checks. Do not automatically penalise multi-column layouts or other formatting unless a measurable extraction or reading-order risk exists. Distinguish missing from unextractable content and avoid duplicate penalties for the same underlying issue.

## 3. Job Match Engine
Extract required and preferred qualifications. Match resume evidence using:
- Exact terms.
- Curated canonical terms and aliases.
- Contextual equivalence only when validated.

Related skills are not equivalent matches. Prevent substring false positives and keyword-stuffing rewards. Return matched, partial, and not-found requirements with evidence.

## 4. Content Quality Engine
Check clarity, action verbs, generic wording, repetition, sentence length, consistency, and missing outcome details. Suggestions must not fabricate achievements or metrics.

## 5. Scoring Engine
Keep three independent weighted scores:
- **ATS Compatibility:** document extraction and structure.
- **Job Match:** evidence coverage against one job description.
- **Content Quality:** clarity, specificity, and consistency.

Scores are Roviq heuristics, not official ATS scores. Version every ruleset and publish its factors and weights. Calibrate thresholds against the synthetic test corpus.

## 6. Points Impact Suggestions
For each actionable finding, show the issue, recommended change, rationale, estimated score impact, and confidence.

Calculate impact by simulating the proposed change and rerunning affected rules. Do not promise fixed point rewards. Recalculate combined suggestions to avoid double-counting overlapping findings. Require user review before applying content changes.

## Shared Finding Contract
Every finding includes rule ID/version, severity, description, evidence, document location, recommendation, and optional confidence and impact simulation.
