# Architecture

Roviq is a modular application built around a shared, versioned resume model. The web app handles user interaction; the API owns validation, authorisation, orchestration, and persistence; specialised engines perform deterministic parsing and evaluation.

## High-Level System Flow

```mermaid
flowchart TB
    U[User / Browser]
    WEB[Next.js Web App<br/>Hosted on Vercel]
    AUTH[Supabase Auth<br/>Sign-in, sessions, access token]
    API[NestJS API<br/>Hosted on Render]
    AUTHZ[Token verification<br/>and resource ownership]
    UP[Upload validation]
    STORE[(Supabase Storage<br/>Private source files and exports)]
    PARSE[Document Parser<br/>PDF.js / DOCX parser]
    NORMAL[Normalized Resume Model<br/>Schema-versioned JSON]
    DB[(Supabase PostgreSQL<br/>Users, resumes, versions, JDs,<br/>analysis runs, findings, metadata)]
    JD[Job Description Parser]
    ATS[ATS Compatibility Engine]
    MATCH[Job Match Engine]
    CONTENT[Content Quality Engine]
    SCORE[Scoring Engine<br/>Independent weighted scores]
    REPORT[Analysis Report<br/>Evidence, findings, Points Impact]
    EDIT[Resume Builder / Repair<br/>User-reviewed changes]
    VERSION[Create immutable<br/>ResumeVersion]
    EXPORT[PDF / DOCX Export]
    DELETE[Document / Resume deletion<br/>and temporary-file cleanup]

    U --> WEB
    WEB <-->|Sign up / sign in / session| AUTH
    WEB -->|API request + access token| API
    API --> AUTHZ
    AUTHZ <-->|Verify token| AUTH
    AUTHZ --> UP
    UP -->|Store original| STORE
    UP -->|Create metadata| DB
    API -->|Read authorised source| STORE
    STORE --> PARSE
    PARSE --> NORMAL
    NORMAL --> DB
    NORMAL --> ATS
    NORMAL --> CONTENT
    WEB -->|Optional job description| API
    API --> JD
    JD --> DB
    JD --> MATCH
    NORMAL --> MATCH
    ATS --> SCORE
    MATCH --> SCORE
    CONTENT --> SCORE
    SCORE -->|Persist run, scores, findings| DB
    SCORE --> REPORT
    REPORT --> WEB
    WEB --> EDIT
    EDIT --> VERSION
    VERSION --> DB
    VERSION -->|Re-analysis| ATS
    VERSION -->|Re-analysis| CONTENT
    VERSION -->|Re-analysis when JD selected| MATCH
    WEB -->|Export request| API
    API --> EXPORT
    EXPORT --> STORE
    EXPORT --> DB
    WEB -->|Delete request| API
    API --> DELETE
    DELETE --> STORE
    DELETE --> DB
```

## Main Modules

- **Web:** Builder, upload, preview, reports, account, and version screens.
- **Authentication:** Supabase Auth manages identity and sessions. NestJS verifies tokens and authorises every protected resource.
- **API:** Upload validation, orchestration, ownership checks, persistence, export, and file lifecycle.
- **Document Parser:** Extracts text, layout signals, and structured fields from selectable-text PDF and DOCX. V1 excludes scanned PDFs and OCR.
- **Job Description Parser:** Extracts required and preferred qualifications for job-specific matching.
- **Evaluation Engines:** ATS compatibility, job matching, and content quality run independently and produce evidence-backed findings.
- **Scoring Engine:** Produces separate, weighted, versioned scores and simulated Points Impact suggestions.
- **Resume Schema:** Shared, versioned contract for parser, builder, engines, and exporters.
- **Persistence:** PostgreSQL stores structured data and metadata; private Supabase Storage stores original uploads and generated exports.

## Key Flows

1. **Upload and analyse:** Validate the file, store it privately, parse it, persist the normalized resume, run relevant engines, and save the analysis against an immutable resume version.
2. **Job-specific analysis:** Parse a job description, associate it with an analysis run, and run the Job Match Engine alongside the other applicable engines.
3. **Edit and re-analyse:** User reviews suggested changes; accepted edits create a new immutable version and can be analysed again.
4. **Export:** Generate PDF/DOCX from structured resume data and store the export privately.
5. **Deletion:** Support deleting source documents independently from the structured resume workspace. Full resume deletion removes associated versions, findings, documents, and variants according to the confirmed deletion flow.

## Design Rules

- A user has a master resume and can create independent job-specific variants.
- Each meaningful edit creates an immutable ResumeVersion.
- Every AnalysisRun references an exact ResumeVersion and engine, scoring-ruleset, and dictionary versions.
- JobDescription is optional for ATS and Content Quality analysis.
- Findings and completed analysis results are immutable.
- Engines are deterministic and side-effect-light wherever possible.
- NestJS verifies identity and resource ownership for every protected operation.
- Keep storage behind an abstraction to preserve migration options.
- Validate uploaded files as untrusted input; never expose public file URLs.
