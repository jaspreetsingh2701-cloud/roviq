# Security Baseline

This document records the practical security controls for Roviq's repository and CI pipeline. It is a baseline, not a claim that the project is immune to supply-chain attacks.

## CI threat model

GitHub Actions executes workflow steps and project code on a runner. A malicious change in a pull request, dependency, or action can therefore execute code during CI.

The current quality workflow reduces the impact of that execution:

- It runs on fresh GitHub-hosted runners, not persistent self-hosted machines.
- Its `GITHUB_TOKEN` is explicitly limited to `contents: read`.
- It does not request deployment credentials, repository write access, package publishing access, or an OIDC token.
- It uses the `pull_request` event rather than `pull_request_target`, so untrusted pull-request code is not combined with a privileged base-repository workflow context.
- Third-party actions are pinned to full commit SHAs verified against their upstream release tags.
- Checkout credential persistence is disabled because later steps do not need authenticated Git access.
- Dependency installation uses the committed pnpm lockfile with `--frozen-lockfile`.

These controls reduce exposure; they do not make executing untrusted code risk-free. Package lifecycle scripts and the code under test still execute in the runner. Action SHA pinning fixes the referenced action revision but does not independently pin every transitive dependency used internally by a composite action.

## What is `GITHUB_TOKEN`, and where did it come from?

We did **not** create a personal access token (PAT), generate a token manually, copy a token from account settings, or add a token value to this repository.

GitHub automatically creates a short-lived, repository-scoped `GITHUB_TOKEN` for each GitHub Actions workflow run. GitHub makes it available to the workflow so approved workflow steps and actions can interact with the repository and GitHub APIs when needed. It is managed by GitHub; there is no token string in this repository for a maintainer to rotate manually.

The token is not automatically all-powerful. Its permissions are controlled by GitHub's repository/organisation Actions settings and can be narrowed by the workflow's `permissions` block. In this workflow, the explicit declaration is:

```yaml
permissions:
  contents: read
```

This means the token is granted read access to repository contents for this workflow. It is not granted repository-content write access, issue/PR write access, package publishing access, or deployment permissions by this declaration. The workflow does not request `id-token: write`, so it does not request GitHub OIDC identity-token permission either.

If a future workflow needs another permission, add only the specific permission required and explain why. Do not change this to broad `write-all` or add permissions just to make a failing step work.

### Where the token is used in this workflow

The checkout action needs to download the repository source. `actions/checkout` uses the workflow's GitHub token by default for that operation. We set:

```yaml
with:
  persist-credentials: false
```

This does **not** stop checkout from using the token to fetch the source. It tells checkout not to leave the token configured as a Git credential in the local Git configuration for later commands. Our quality-check job does not need to push commits or make authenticated Git operations, so retaining that credential would be unnecessary.

The remaining steps install dependencies and run lint, type checking, tests, and builds. They do not need repository write permissions. The token is not passed as a custom environment variable to our project scripts.

### What this protects against — and what it does not

The read-only token limits what a compromised step can do to the GitHub repository through that token's permissions. For example, it should not be able to push a commit, change repository files, or publish a release using this token's permissions.

It does **not** make the runner a sealed environment:

- Code executed during CI can still read files available to the job, including checked-out source and installed dependencies.
- Malicious code can still attempt outbound network connections and send data it can access.
- A compromised action may access the GitHub token if it is available to that action through the Actions context.
- Read-only access can still expose private repository contents to a malicious step.
- Dependency install lifecycle scripts and test/build commands execute code on the runner.

That is why this workflow also avoids adding application secrets, deployment credentials, and publishing credentials. Keep those out of ordinary pull-request quality checks. If a future deployment workflow is added, isolate it into a separate workflow/job with narrowly scoped permissions, protected environments, and approvals.

### How to verify the setting

1. Open the Roviq repository on GitHub.
2. Go to **Settings → Actions → General**.
3. Find **Workflow permissions**.
4. Choose **Read repository contents permission** as the default, if that option is available.
5. Save the setting.
6. Also inspect the workflow file at `.github/workflows/ci.yml` and confirm it still contains `permissions: contents: read`.

The repository setting is the default for workflows. The explicit workflow-level permission is the configuration we added to this CI workflow. Both should remain restrictive.

## Repository settings to verify

Some controls live in GitHub repository settings and cannot be established by files in this repository. A repository administrator should verify the following under **Settings**:

### Actions → General

- Set the repository's default workflow token permission to **Read repository contents** (or the most restrictive available option). The workflow-level `permissions` block below explicitly limits this CI job regardless of a broader default.
- Keep GitHub Actions creation/approval of pull requests disabled unless a reviewed workflow genuinely needs it.
- Restrict allowed actions to trusted sources where practical.
- Enable **Require actions to be pinned to a full-length commit SHA**.
- Require approval for external contributor workflows before they execute, using the strictest practical setting for this personal project.

### Rules → Rulesets

For the `main` branch, configure a pull-request workflow rather than relying only on deletion and force-push protections:

- Require a pull request before merging.
- Require at least one approval where a second reviewer is available; for a solo-maintained repository, recognise that this may need a documented owner-only exception.
- Require the CI quality check to pass before merging.
- Dismiss stale approvals when new commits are pushed, if supported by the selected ruleset.
- Keep deletion and non-fast-forward updates blocked.
- Restrict changes to `.github/workflows/**` and other security-sensitive configuration to reviewed changes where practical.

A ruleset's presence alone does not prove these requirements are enabled; inspect its actual rules and branch targeting.

### Security → Code security and analysis

- Enable Dependabot alerts and security updates.
- Enable secret scanning and push protection if available for the repository.
- Enable private vulnerability reporting so security issues can be reported without publishing exploit details.
- Review any existing alerts and remediate them rather than treating the feature being enabled as proof of a clean dependency tree.

## Maintainer checklist for workflow changes

Before approving a change to `.github/workflows/**`:

1. Read the complete workflow diff, including triggers, permissions, environment variables, and shell commands.
2. Verify every external action's owner, repository, release tag, and full commit SHA from the upstream repository.
3. Check whether the workflow introduces secrets, write permissions, deployment environments, OIDC permissions, or self-hosted runners.
4. Treat dependency and build scripts as executable code; review lockfile changes and unexpected package additions.
5. Confirm the CI run is expected and inspect unexpected outbound network activity or artifacts.
6. Rotate any credential that may have been exposed; do not assume deleting a workflow or branch revokes a copied secret.

## Dependency update policy

Dependabot is configured to propose weekly updates for workspace dependencies and GitHub Actions. Review each update and its lockfile/workflow diff before merging. Do not enable automatic merging for dependency or workflow updates without a separate review policy.

### Dependency remediation record — December 2026

The dependency remediation on `security/dependency-audit-remediation` made these direct dependency changes:

- Next.js: `16.4.2` → `16.4.6`.
- Zod: `3.25.76` → `4.6.6`; shared schemas were updated to use the Zod 4 `z.record(keySchema, valueSchema)` signature.
- Prisma CLI and client remain at `6.19.3`; no Prisma major-version migration was performed.

The root pnpm overrides pin these transitive dependencies:

| Override | Purpose |
|---|---|
| `deepmerge-ts: 8.0.0` | Resolve the patched version in Prisma's configuration dependency tree. |
| `effect: 3.22.1` | Resolve the patched version in Prisma's configuration dependency tree. |
| `glob: 14.0.8` | Resolve a patched glob version across the workspace dependency tree. |
| `glob>minimatch: 11.0.13` | Use a patched minimatch beneath glob. |
| `test-exclude>minimatch: 11.0.13` | Use a patched minimatch beneath Jest's test-exclude dependency. |

Keep overrides as narrow as practical. Before changing one, inspect the dependency path and declared range, check runtime support and release notes, and test the consumers. Do not apply broad major-version overrides or indiscriminate `@latest` upgrades just to silence an audit warning. Remove an override when upstream dependencies resolve to a safe version without it.

Validation reported for this remediation:

- `pnpm audit`: no known vulnerabilities found.
- `pnpm audit --prod`: no known vulnerabilities found.
- `pnpm check`: lint, typecheck, tests, and builds passed.

These are results for the lockfile at the time of validation, not a permanent guarantee. Rerun the audits after dependency or lockfile changes. A clean dependency audit does not prove that application code is free of security defects.

The CI workflow runs `pnpm audit --prod` as a blocking check. The full `pnpm audit` remains part of the local dependency-update checklist so development and test dependencies are reviewed too.

## Known limitations

- This repository workflow does not currently deploy or publish artifacts.
- The GitHub connector cannot inspect repository secrets or all account-level Actions settings. Their presence and scope must be reviewed in GitHub Settings.
- A read-only token does not prevent malicious code from reading data already present on the runner or sending it over the network. Keep secrets out of quality-check jobs.
- SHA pinning is an important baseline, not a substitute for reviewing upstream action code and release provenance.
