# Architecture

Roviq is a modular application built around a shared, versioned resume model.

## High-Level Flow

    Browser -> Vercel (Next.js) -> Render (NestJS API)
                                      |
                  +-------------------+------------------+
                  |                   |                  |
            Supabase Auth       PostgreSQL        Supabase Storage
            identity/session    structured data   private documents
                  |
           Resume services -> Parser -> Evaluation engines -> Report
                                          |                    |
                                    ATS / Match / Content   Scores/findings

## Main Modules
- **Web:** Builder, upload, preview, reports, account, and version screens.
- **API:** Token verification, authorisation, orchestration, persistence, and file lifecycle.
- **Document Parser:** PDF/DOCX text, layout signals, and structured fields. V1 excludes scanned PDFs and OCR.
- **Evaluation Engines:** Independent deterministic checks with evidence.
- **Scoring Engine:** Weighted, versioned scores and simulated Points Impact.
- **Resume Schema:** Shared contract for parser, builder, engines, and exporters.
- **Storage:** Private Supabase buckets for original uploads and exports; PostgreSQL stores metadata and structured content.

## Design Rules
- A user has a master resume and can create independent job-specific variants.
- Each meaningful edit creates an immutable ResumeVersion.
- Every AnalysisRun references an exact ResumeVersion and engine/ruleset/dictionary versions.
- JobDescription is optional for ATS and Content Quality analysis.
- Findings and completed analysis results are immutable.
- Engines are pure or side-effect-light wherever possible.
- NestJS verifies identity and resource ownership for every protected operation.
- Keep storage behind an abstraction to preserve migration options.
- Validate uploaded files as untrusted input; never expose public file URLs.
