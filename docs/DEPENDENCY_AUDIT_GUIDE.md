# Dependency Audit Guide

Use this guide when updating dependencies or investigating a security advisory.

## Routine audit

Run from the repository root:

```powershell
pnpm install --frozen-lockfile
pnpm audit
pnpm audit --prod
pnpm check
```

- `pnpm audit` reviews the full dependency tree, including development and test dependencies.
- `pnpm audit --prod` reviews production dependencies only.
- `pnpm check` runs lint, type checking, tests, and production builds.

Do not describe the entire dependency tree as clean if only the production audit passes.

## Remediation workflow

1. Record the advisory, affected package, vulnerable version range, and fixed version.
2. Identify the dependency path:

   ```powershell
   pnpm why <package-name>
   ```

3. Inspect the parent package's declared range and the candidate package's supported Node versions:

   ```powershell
   pnpm view <parent-package> version dependencies.<package-name>
   pnpm view <package-name>@<version> engines
   ```

4. Prefer, in order:
   - a compatible direct dependency update;
   - a compatible parent/transitive dependency update;
   - a narrowly scoped pnpm override when the fixed version is compatible with the consumer's API and runtime requirements.
5. Avoid indiscriminate `@latest` upgrades and broad major-version overrides.
6. Regenerate the lockfile with `pnpm install`.
7. Re-run `pnpm why`, both audit commands, and `pnpm check`.
8. Review the changed-file summary and ensure unrelated work or untracked fixtures are not included.
9. Update `SECURITY.md` and `TECHNOLOGY_STACK.md` when supported versions or override policy changes.

## December 2026 remediation record

- Next.js upgraded from `16.4.2` to `16.4.6`.
- Zod upgraded from `3.25.76` to `4.6.6`; shared schema record declarations were updated to the Zod 4 two-argument form.
- Prisma CLI and client remained at `6.19.3`.
- Root pnpm overrides were added for `deepmerge-ts@8.0.0`, `effect@3.22.1`, and `glob@14.0.8`.
- Scoped overrides resolve `minimatch@11.0.13` under `glob` and `test-exclude`.

Validation reported for the remediation branch:

- `pnpm audit`: no known vulnerabilities found.
- `pnpm audit --prod`: no known vulnerabilities found.
- `pnpm check`: lint, typecheck, tests, and builds passed.

These are recorded results from the remediation run, not a permanent guarantee. Re-run the commands against the current lockfile before release.

## Override policy

- Keep overrides as narrow as practical.
- Document the advisory and dependency path that justify each override.
- Confirm compatibility with the parent package and supported Node versions.
- Re-test the consumers of the overridden package.
- Remove temporary overrides when upstream dependencies resolve to safe versions without them.
- Never use an override as a substitute for reviewing a breaking API change.

## CI policy

The CI workflow runs `pnpm audit --prod` as a blocking check after the frozen-lockfile install. The full audit remains part of the local dependency-update checklist so development and test dependencies are reviewed too.
