# Architecture

Roviq is a modular application built around a shared, structured resume model.

## High-Level Flow

```text
                 Next.js Web App
                       |
          +------------+------------+
          |            |            |
       Builder      Analyzer      JD Input
          |            |            |
      Resume JSON  Document Parser  JD Parser
          |            |            |
          +------ ATS Intelligence -+
                       |
       +---------------+----------------+
       |               |                |
  ATS Engine      Job Match Engine   Content Engine
       |               |                |
       +---------- Scoring Engine ------+
                       |
                Evidence Report
                       |
          Repair / Version / Export
```

## Main Modules

- **Web:** Builder, upload, preview, reports, account and version screens.
- **API:** Authentication-aware endpoints, orchestration, persistence, and file lifecycle.
- **Document Parser:** Converts PDF/DOCX into text, layout signals, and structured fields.
- **Evaluation Engines:** Run independent checks and return findings with evidence.
- **Resume Schema:** Shared, versioned data contract used by parser, builder, engines, and exporters.
- **Export:** Generates PDF and DOCX from the same structured resume data.

## Design Rules

- Engines must be pure or side-effect-light modules wherever possible.
- Store original files separately from normalized resume data.
- Store each analysis with the resume version and engine/rule-set version used.
- Never let a score exist without its contributing checks and evidence.
- Treat uploaded files as untrusted input; validate type, size, and content.
