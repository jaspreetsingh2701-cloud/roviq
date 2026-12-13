# Technology Stack

Recommended stack for the first implementation. Keep dependencies replaceable and avoid unnecessary infrastructure.

| Area | Technology | Purpose |
|---|---|---|
| Web app | Next.js + TypeScript | UI, routing, server-rendered pages |
| UI | Tailwind CSS + shadcn/ui | Accessible, consistent interface |
| Client state | Zustand | Builder and editor state |
| Forms | React Hook Form + Zod | Form handling and validation |
| API | NestJS + TypeScript | Modular backend |
| Database | PostgreSQL + Prisma | Users, resumes, versions, reports |
| Authentication | Supabase Auth | Sign-in and session management |
| PDF parsing | PDF.js | Text, coordinates, and page extraction |
| DOCX parsing | JSZip + XML parser + Mammoth.js | DOCX structure and text extraction |
| OCR (optional) | Tesseract.js | Text extraction from scanned documents |
| PDF export | @react-pdf/renderer | Generate PDF resumes |
| DOCX export | docx | Generate Word resumes |
| Testing | Jest, RTL, Playwright | Unit, component, and end-to-end tests |

## Repository Structure

```text
apps/
  web/
  api/
packages/
  resume-schema/
  document-parser/
  ats-engine/
  jd-engine/
  content-engine/
  scoring-engine/
  resume-templates/
  resume-export/
  shared-utils/
```

## Guardrails

- TypeScript across application and shared packages.
- Keep parsing and evaluation logic independent from the UI.
- Prefer deterministic libraries and locally executed processing.
- Do not add LLMs, AI SDKs, or external AI APIs.
- Confirm library maintenance, licensing, and security before adoption.
