# Roviq

**Resumes, refined.**

Roviq is a resume intelligence platform for building, analysing, and improving resumes through transparent, deterministic checks — with no AI dependency.

## Documentation

- [Documentation index](docs/README.md)
- [M0 Codebase Guide](docs/M0_CODEBASE_GUIDE.md) — learn the monorepo, configuration, CI, Next.js, NestJS, testing, and shared schema.

## Requirements

- Node.js 20.9 or newer (Node 22 recommended)
- pnpm 10.26.1 (Corepack recommended)

## Getting Started

```bash
corepack enable
pnpm install
pnpm dev
```

- Web: http://localhost:3000
- API health: http://localhost:4000/api/health

Copy `.env.example` to the appropriate app environment files when configuring Supabase and database access. The web and API scaffolds can start locally without Supabase credentials.

## Quality Checks

```bash
pnpm check
```

## Project Status

M1 — Parsing in progress (M1.1 parser foundation and M1.2 PDF extraction/reconstruction merged; M1.3 DOCX extraction in progress). See the [development roadmap](docs/DEVELOPMENT_ROADMAP.md).
