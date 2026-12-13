# Data Schema

This is the initial conceptual model. Final database fields can evolve without changing the shared resume contract unnecessarily.

## Core Entities

| Entity | Purpose |
|---|---|
| User | Account and ownership |
| Resume | Logical resume record |
| ResumeVersion | Immutable snapshot of resume content |
| ResumeDocument | Original upload or generated export metadata |
| JobDescription | Saved job posting text and extracted requirements |
| AnalysisRun | Results for one resume version and optional job description |
| Finding | Individual check result with evidence and severity |
| Template | Versioned resume layout definition |

## Resume JSON

```json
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
  "experience": [
    {
      "company": "",
      "title": "",
      "location": "",
      "startDate": "",
      "endDate": "",
      "highlights": []
    }
  ],
  "education": [],
  "certifications": [],
  "projects": [],
  "customSections": []
}
```

## Analysis Finding

Each finding should include:

- `id`, `engine`, `ruleId`, and `ruleVersion`
- `severity`: info, low, medium, or high
- `title` and concise `description`
- `evidence`: extracted text or measured layout signal
- `location`: page, section, and optional bounding box
- `recommendation` and optional `confidence`

## Data Rules

- Keep dates in a normalized, unambiguous format.
- Preserve source text and source locations where possible.
- Distinguish missing data from data that could not be extracted.
- Version the schema and provide migrations for persisted records.
- Never silently overwrite an earlier resume version.
