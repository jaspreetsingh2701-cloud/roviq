# Technology Stack

V1 stack. Keep dependencies replaceable and infrastructure lean.

| Area | Technology | Purpose |
|---|---|---|
| Monorepo | pnpm workspaces + Turborepo | Dependency and task orchestration |
| Web app | Next.js 16.4.6 + TypeScript | UI and routing |
| UI | Tailwind CSS + shadcn/ui | Accessible interface |
| Client state | Zustand | Builder/editor state |
| Forms | React Hook Form + Zod 4.6.6 | Forms and validation |
| API | NestJS + TypeScript | Backend modules and business logic |
| Database | Supabase PostgreSQL + Prisma 6.19.3 | Structured application data |
| Authentication | Supabase Auth | Identity and sessions |
| File storage | Supabase Storage (private buckets) | Original PDF/DOCX and exports |
| PDF parsing | PDF.js | Text, coordinates, and page extraction |
| DOCX parsing | JSZip + fast-xml-parser (M1.3.1); Mammoth.js planned for M1.3.3 | Bounded OOXML package intake and XML validation now; semantic conversion later |
| PDF export | @react-pdf/renderer | PDF generation |
| DOCX export | docx | Word generation |
| Testing | Jest, RTL, Playwright, Node test runner | Unit, component, and E2E tests |
| Web hosting | Vercel | Next.js deployment |
| API hosting | Render | NestJS deployment |

## Repository Structure

    apps/
      web/                 # Next.js frontend
      api/                 # NestJS backend
    packages/
      resume-schema/       # Shared Zod schema and TypeScript types
      document-parser/     # Parser contracts, registry, and PDF/DOCX adapters (M1)
      ats-engine/          # Add in M2
      jd-engine/           # Add in M4
      content-engine/      # Add in M5
      scoring-engine/      # Add in M2
      resume-templates/    # Add in M3
      resume-export/       # Add in M3
      shared-utils/        # Add when shared utilities emerge

## Guardrails
- PDF and DOCX only in V1; OCR and scanned-document support are deferred.
- Keep parsing and evaluation independent from UI and hosting providers.
- PostgreSQL is the source of truth for structured data.
- Store files in private object storage, not as database blobs.
- Route file operations through an authorised backend/storage abstraction.
- Keep secrets out of source control; separate development and production configuration.
- No LLMs, AI SDKs, or external AI APIs.
- Check dependency maintenance, licensing, and security before adoption.

## Key npm Packages

Current dependencies from the workspace manifests. Links open each package on npm.

| Package | What it does |
|---|---|
| [next](https://www.npmjs.com/package/next) | React framework for the web app, routing, and server rendering. |
| [react](https://www.npmjs.com/package/react) / [react-dom](https://www.npmjs.com/package/react-dom) | Build and render the user interface. |
| [@nestjs/core](https://www.npmjs.com/package/@nestjs/core) / [@nestjs/common](https://www.npmjs.com/package/@nestjs/common) | Backend application framework and core APIs. |
| [@prisma/client](https://www.npmjs.com/package/@prisma/client) / [prisma](https://www.npmjs.com/package/prisma) | Type-safe database access and schema/migration tooling. |
| [zod](https://www.npmjs.com/package/zod) | Runtime validation and shared TypeScript schemas. |
| [pdfjs-dist](https://www.npmjs.com/package/pdfjs-dist) | Extract selectable text, page information, and text geometry from PDFs. |
| [jszip](https://www.npmjs.com/package/jszip) | Read DOCX as an in-memory ZIP package; enforce archive and entry limits. |
| [fast-xml-parser](https://www.npmjs.com/package/fast-xml-parser) | Validate and parse DOCX OOXML parts with bounded XML nesting and entity processing disabled. |
| [class-validator](https://www.npmjs.com/package/class-validator) / [class-transformer](https://www.npmjs.com/package/class-transformer) | Validate and transform incoming API DTOs. |
| [helmet](https://www.npmjs.com/package/helmet) | Apply security-related HTTP headers in the API. |
| [rxjs](https://www.npmjs.com/package/rxjs) / [reflect-metadata](https://www.npmjs.com/package/reflect-metadata) | Reactive utilities and metadata support used by NestJS. |
| [typescript](https://www.npmjs.com/package/typescript) | Static typing and compilation across the monorepo. |
| [turbo](https://www.npmjs.com/package/turbo) / [pnpm](https://www.npmjs.com/package/pnpm) | Run workspace tasks and manage monorepo dependencies. |
| [eslint](https://www.npmjs.com/package/eslint) / [prettier](https://www.npmjs.com/package/prettier) | Code quality checks and consistent formatting. |
| [jest](https://www.npmjs.com/package/jest) / [ts-jest](https://www.npmjs.com/package/ts-jest) | Run unit tests, including TypeScript tests. |
| [jest-environment-jsdom](https://www.npmjs.com/package/jest-environment-jsdom) | Provide a browser-like environment for UI tests. |

**Planned, not installed yet:** [mammoth](https://www.npmjs.com/package/mammoth) is planned for M1.3.3, where semantic HTML conversion will be reconciled with raw OOXML evidence. It is not yet a workspace dependency.

## Dependency security overrides

The root `package.json` currently pins these transitive dependency versions through pnpm overrides:

- `deepmerge-ts`: `8.0.0`
- `effect`: `3.22.1`
- `glob`: `14.0.8`
- `glob>minimatch`: `11.0.13`
- `test-exclude>minimatch`: `11.0.13`

See [SECURITY.md](./SECURITY.md) and [DEPENDENCY_AUDIT_GUIDE.md](./DEPENDENCY_AUDIT_GUIDE.md) for rationale, policy, and validation commands.

Keep this inventory aligned with the workspace `package.json` files; proposed stack items are not necessarily installed dependencies.
