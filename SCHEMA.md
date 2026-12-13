# Data Schema

Initial relational model for V1. PostgreSQL stores relationships and ownership; JSONB stores validated, versioned resume and evidence payloads.

## Core Entities
| Entity | Purpose |
|---|---|
| User | Account identity and ownership (identity managed by Supabase Auth) |
| Resume | Master resume or job-specific variant |
| ResumeVersion | Immutable snapshot of resume content |
| ResumeDocument | Uploaded source or generated export metadata and storage key |
| JobDescription | Reusable job posting and extracted requirements |
| AnalysisRun | Results for one resume version and optional job description |
| Finding | Immutable check result, evidence, and recommendation |
| Template | Versioned resume layout definition |

## Relationships and Rules
- User 1:N Resume.
- A master Resume can have many variants; each variant references its master and remains an independent copy.
- Resume 1:N ResumeVersion.
- ResumeVersion 1:N ResumeDocument and 1:N AnalysisRun.
- JobDescription 1:N AnalysisRun; optional for ATS and Content Quality runs.
- AnalysisRun 1:N Finding.
- Enforce same-user ownership across master/variant, documents, job descriptions, and analysis records.
- Never silently overwrite a version. Restoring an old version creates a new version.
- Deleting a master requires an explicit decision about its variants.

## Resume JSON

    {
      "schemaVersion": "1.0",
      "basics": {
        "name": "",
        "email": "",
        "phone": "",
        "location": "",
        "links": []
      },
      "summary": "",
      "skills": [],
      "experience": [],
      "education": [],
      "certifications": [],
      "projects": [],
      "customSections": []
    }

## Analysis and Finding Data

Each AnalysisRun records:
- Exact resumeVersionId and optional jobDescriptionId.
- Engine, scoring-ruleset, and dictionary versions.
- Status, timestamps, independent scores, and score breakdowns.

Each Finding records:
- Engine, ruleId, ruleVersion, and severity.
- Description, evidence, source location, and confidence.
- Recommendation and optional Points Impact simulation details.

## File and Privacy Rules
- Store file bytes in private Supabase Storage; store storage keys, type, size, and ownership metadata here.
- Keep structured resume content independent from the original uploaded file.
- Users can delete a source document while retaining structured resume data and analysis, subject to product confirmation.
- Resume deletion removes associated versions, findings, documents, and variants according to the confirmed deletion flow.
- Apply documented backup expiry; deletion from live systems may not immediately remove backup copies.
