# M0 Codebase Guide

This guide is a learning companion for the M0 scaffold. It explains what the files configure, why the tools exist, and how the web app, API, shared package, and CI fit together.

## 1. Repository map

```text
roviq/
├── apps/
│   ├── web/                  Next.js browser application
│   └── api/                  NestJS Node.js API
├── packages/
│   └── resume-schema/        Shared Zod resume contract
├── docs/                     Product and engineering decisions
└── .github/workflows/        GitHub Actions automation
```

This is a **monorepo**: related applications and packages live in one Git repository. They can still be built and deployed independently.

- **pnpm workspaces** discover the packages and link local dependencies.
- **Turborepo** runs scripts across workspace packages, respecting dependencies and caching eligible outputs.
- **apps/** contains deployable applications.
- **packages/** contains reusable code shared by applications.

## 2. Repository and tool configuration

| File | Purpose | What to learn |
|---|---|---|
| `.editorconfig` | Editor defaults | Keeps indentation, line endings, and final newlines consistent across IDEs. |
| `.env.example` | Environment template | Documents configuration names without real credentials. `NEXT_PUBLIC_` values are exposed to browser code; never put server secrets behind this prefix. |
| `.gitignore` | Git exclusions | Prevents dependencies, build output, logs, and local secrets from being committed. The exception keeps the safe `.env.example` tracked. |
| `.npmrc` | Package-manager behaviour | Controls peer dependency installation. The relaxed peer setting is a scaffold convenience and should be revisited as dependencies stabilise. |
| `.prettierrc.json` | Formatting rules | JSON cannot contain comments. It enables semicolons, single quotes, trailing commas, and a 100-character print width. |
| `package.json` | Root metadata and scripts | JSON cannot contain comments. Root scripts are explained below. |
| `pnpm-workspace.yaml` | Workspace discovery | The globs include direct children of `apps` and `packages`. |
| `turbo.json` | Task graph and caching | JSON cannot contain comments. Task behaviour is explained below. |
| `tsconfig.base.json` | Shared TypeScript settings | TypeScript configuration supports JSONC comments. Projects inherit the strict compiler defaults. |
| `eslint.config.mjs` | Lint rules | Uses ESLint's flat-config API with JavaScript and TypeScript rule sets. |
| `.github/workflows/ci.yml` | CI workflow | Runs the same quality gate on GitHub-hosted clean runners. |

### Root package scripts

The root `package.json` provides one command interface for the whole repository:

| Command | What it does |
|---|---|
| `pnpm dev` | Starts workspace development tasks in parallel. |
| `pnpm build` | Builds workspace packages/apps in dependency order. |
| `pnpm lint` | Runs ESLint across workspace packages. |
| `pnpm typecheck` | Runs TypeScript checks without emitting files. |
| `pnpm test` | Runs available Jest suites. |
| `pnpm format` | Formats supported files with Prettier. |
| `pnpm format:check` | Checks formatting without modifying files. |
| `pnpm check` | Runs lint, typecheck, tests, and builds sequentially; stops at the first failure. |

### Turborepo task graph

The root `turbo.json` declares:

- `build`: `^build` means build this package's workspace dependencies first; cache declared output folders.
- `dev`: disable caching because development servers are long-running processes.
- `lint` and `typecheck`: run the same task in dependencies first.
- `test`: run dependency tests first and cache declared coverage output.

Turborepo uses each package's own scripts; it does not replace Next.js, NestJS, Jest, or TypeScript.

## 3. GitHub Actions: CI explained

The workflow in `.github/workflows/ci.yml` has four stages:

1. **Trigger** — run for every pull request and for pushes to `main`.
2. **Permissions** — `contents: read` follows least privilege because checks do not need to push commits or modify repository contents.
3. **Environment** — create a clean Ubuntu runner, check out the triggering commit, install the pinned pnpm version, and configure Node 22.
4. **Validation** — install dependencies and execute `pnpm check`.

The current scaffold does not yet commit `pnpm-lock.yaml`, so CI uses `--no-frozen-lockfile`. After the lockfile is committed, change the install command to `pnpm install --frozen-lockfile`. The lockfile records the resolved dependency graph, making installs repeatable across machines.

CI is an independent check against the exact commit on GitHub; it is not a substitute for understanding and running the commands locally.

## 4. Web application: Next.js

The browser app lives in `apps/web`.

| File | Why it exists |
|---|---|
| `package.json` | Declares Next.js, React, Tailwind, Jest, shared-schema dependency, and app scripts. |
| `next.config.ts` | Typed Next.js framework configuration; enables React Strict Mode. |
| `tsconfig.json` | Browser TypeScript settings, Next.js plugin, and the `@/*` source import alias. |
| `postcss.config.mjs` | Connects Tailwind CSS v4 to the PostCSS pipeline. |
| `src/app/layout.tsx` | Root App Router layout, HTML document shell, metadata, and global stylesheet import. |
| `src/app/page.tsx` | The page rendered at the `/` route. |
| `src/app/globals.css` | Global Tailwind import and browser baseline styles. |
| `jest.config.cjs` | Configures Jest through Next.js's Jest integration and jsdom. |
| `next-env.d.ts` | Generated Next.js type references. Do not edit manually; Next.js maintains it. |

### Next.js concepts

- **App Router**: file-system routing under `src/app`; a `page.tsx` file defines a route.
- **Root layout**: wraps route content and defines the shared HTML document shell.
- **Metadata**: the exported `metadata` object supplies page title and description.
- **Server Components**: App Router components are Server Components by default. Add `'use client'` only when browser state, effects, or event handlers are needed.
- **Strict Mode**: adds development checks that help reveal unsafe React patterns; it is not a production rendering mode.

## 5. API application: NestJS

The API lives in `apps/api`.

| File | Why it exists |
|---|---|
| `package.json` | Declares NestJS, Prisma, Jest, TypeScript dependencies and API scripts. |
| `nest-cli.json` | Tells the Nest CLI where source files live and to clear output before builds. JSON format; details are documented here. |
| `tsconfig.json` | Compiler settings, including decorator metadata used by Nest dependency injection. |
| `tsconfig.build.json` | Build-specific overrides and exclusions for tests. |
| `src/main.ts` | Bootstraps Nest and applies global HTTP configuration. |
| `src/app.module.ts` | Root dependency-injection module where feature modules will be registered. |
| `src/health.controller.ts` | Maps GET requests to the health response. |
| `src/health.controller.spec.ts` | Unit test for the controller's response contract. |
| `jest.config.cjs` | Configures Jest and ts-jest for API unit tests. |
| `prisma/schema.prisma` | Prisma Client generator and PostgreSQL datasource declaration. |

### NestJS concepts in this scaffold

- **Bootstrap**: `NestFactory.create(AppModule)` creates the application from the root module.
- **Module**: groups controllers and providers into a dependency-injection boundary.
- **Controller**: handles incoming HTTP requests.
- **Decorator**: metadata on classes/methods/parameters; Nest uses it to discover routes and dependencies.
- **Global prefix**: `setGlobalPrefix('api')` makes the controller route `/health` available at `/api/health`.
- **Helmet**: adds common HTTP security headers; it is baseline hardening, not complete security.
- **CORS**: tells browsers which origins may read cross-origin responses. It is not authentication and does not block non-browser clients.
- **ValidationPipe**: validates/transforms DTOs when DTO classes and validation decorators are introduced. `whitelist` strips properties without validation decorators; `forbidNonWhitelisted` rejects them instead.
- **Liveness endpoint**: reports whether the process responds. This M0 endpoint intentionally does not test database connectivity.

## 6. Shared resume schema

`packages/resume-schema` is the first shared domain contract.

- **Zod** defines runtime validation schemas.
- **Type inference** (`z.infer<typeof schema>`) derives TypeScript types from the runtime schema, helping validation and compile-time types stay aligned.
- **Schema version** identifies the shape of a resume payload. Resume versions and analysis runs can record it to make historical data interpretable.
- **Defaults** allow a new or imported resume to begin with empty optional sections.
- **Workspace dependency** lets web and API import the same package through `workspace:*`.

The experience, education, certification, project, and custom-section objects are intentionally broad placeholders in M0. Replace them with explicit validated models as parser and builder requirements become clear.

## 7. Prisma and PostgreSQL

The Prisma schema currently declares a PostgreSQL datasource and Prisma Client generator.

- `DATABASE_URL` is the application connection string.
- `DIRECT_URL` is a separate direct connection, commonly used for migrations when runtime connections are pooled.
- The generator creates the Prisma Client API used by application code.
- M0 creates no domain models, migrations, database instance, or live connection.

Prisma is an ORM and schema/migration tool; PostgreSQL remains the database.

## 8. Testing configuration

- **Jest** is the test runner.
- **ts-jest** transforms TypeScript files for Jest.
- **jsdom** provides browser-like DOM APIs for web component tests.
- **node** is the lighter test environment for API unit tests.
- **TestingModule** creates a small Nest dependency-injection container for isolated tests.

The web test script currently uses `--passWithNoTests` because no web tests exist yet. This keeps the scaffold from failing before UI tests are introduced; real component tests should be added with the first interactive features.

## 9. Why some files have no inline comments

These formats reject comments and must remain valid JSON:

- `package.json` files — package metadata, scripts, and dependencies.
- `.prettierrc.json` — formatter settings.
- `turbo.json` — task graph.
- `nest-cli.json` — Nest CLI settings.

Their purpose is documented here instead of inserting invalid syntax. `apps/web/next-env.d.ts` is generated by Next.js and should not be edited manually.

## 10. File-by-file inventory for M0

| Path | Responsibility |
|---|---|
| `.editorconfig` | Editor consistency. |
| `.env.example` | Environment variable template. |
| `.github/workflows/ci.yml` | Automated quality checks. |
| `.gitignore` | Excludes local/generated files from Git. |
| `.npmrc` | Package manager settings. |
| `.prettierrc.json` | Formatting policy. |
| `package.json` | Root scripts, runtime and tooling dependencies. |
| `pnpm-workspace.yaml` | Workspace package discovery. |
| `turbo.json` | Monorepo task graph and cache outputs. |
| `tsconfig.base.json` | Shared TypeScript defaults. |
| `eslint.config.mjs` | Repository lint configuration. |
| `apps/web/package.json` | Web dependencies and scripts. |
| `apps/web/next.config.ts` | Next.js configuration. |
| `apps/web/tsconfig.json` | Web TypeScript configuration. |
| `apps/web/jest.config.cjs` | Web Jest configuration. |
| `apps/web/next-env.d.ts` | Generated Next.js type declarations. |
| `apps/web/postcss.config.mjs` | Tailwind/PostCSS integration. |
| `apps/web/src/app/globals.css` | Global styles. |
| `apps/web/src/app/layout.tsx` | Root page layout and metadata. |
| `apps/web/src/app/page.tsx` | Initial home route. |
| `apps/api/package.json` | API dependencies and scripts. |
| `apps/api/nest-cli.json` | Nest CLI configuration. |
| `apps/api/tsconfig.json` | API TypeScript configuration. |
| `apps/api/tsconfig.build.json` | Production compiler overrides. |
| `apps/api/jest.config.cjs` | API Jest configuration. |
| `apps/api/prisma/schema.prisma` | Prisma datasource and client generator. |
| `apps/api/src/main.ts` | API bootstrap and global middleware/pipes. |
| `apps/api/src/app.module.ts` | Nest root module. |
| `apps/api/src/health.controller.ts` | Health endpoint. |
| `apps/api/src/health.controller.spec.ts` | Health endpoint unit test. |
| `packages/resume-schema/package.json` | Shared schema package metadata. |
| `packages/resume-schema/tsconfig.json` | Shared schema compiler settings. |
| `packages/resume-schema/src/index.ts` | Versioned Zod contract and inferred types. |
| `README.md` | Contributor entry point and local commands. |
| `docs/DEVELOPMENT_ROADMAP.md` | Milestone scope and exit criteria. |
| `docs/TECHNOLOGY_STACK.md` | Technology choices and planned package layout. |

## 11. Suggested learning sequence

1. Read root `package.json`, `pnpm-workspace.yaml`, and `turbo.json` to understand workspaces and task orchestration.
2. Read the CI workflow to understand how GitHub runs checks on a clean machine.
3. Start the web app and trace `layout.tsx` → `page.tsx`.
4. Start the API and trace `main.ts` → `app.module.ts` → `health.controller.ts`.
5. Run the API unit test and inspect the Jest configuration.
6. Import the shared resume schema and try valid and invalid sample payloads.
7. Read the Prisma schema; models and migrations will be added with the persistence milestone.

## 12. Commands to explore

```bash
# List workspace packages.
pnpm -r list --depth -1

# Start only the API.
pnpm --filter @roviq/api dev

# Start only the web application.
pnpm --filter @roviq/web dev

# Run API unit tests.
pnpm --filter @roviq/api test

# Run the full quality pipeline.
pnpm check
```
