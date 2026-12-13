# Technology Stack

V1 stack. Keep dependencies replaceable and infrastructure lean.

| Area | Technology | Purpose |
|---|---|---|
| Web app | Next.js + TypeScript | UI and routing |
| UI | Tailwind CSS + shadcn/ui | Accessible interface |
| Client state | Zustand | Builder/editor state |
| Forms | React Hook Form + Zod | Forms and validation |
| API | NestJS + TypeScript | Backend modules and business logic |
| Database | Supabase PostgreSQL + Prisma | Structured application data |
| Authentication | Supabase Auth | Identity and sessions |
| File storage | Supabase Storage (private buckets) | Original PDF/DOCX and exports |
| PDF parsing | PDF.js | Text, coordinates, and page extraction |
| DOCX parsing | JSZip + XML parser + Mammoth.js | DOCX structure and text |
| PDF export | @react-pdf/renderer | PDF generation |
| DOCX export | docx | Word generation |
| Testing | Jest, RTL, Playwright | Unit, component, and E2E tests |
| Web hosting | Vercel | Next.js deployment |
| API hosting | Render | NestJS deployment |

## Repository Structure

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

## Guardrails
- PDF and DOCX only in V1; OCR and scanned-document support are deferred.
- Keep parsing and evaluation independent from UI and hosting providers.
- PostgreSQL is the source of truth for structured data.
- Store files in private object storage, not as database blobs.
- Route file operations through an authorised backend/storage abstraction.
- Keep secrets out of source control; separate development and production configuration.
- No LLMs, AI SDKs, or external AI APIs.
- Check dependency maintenance, licensing, and security before adoption.
