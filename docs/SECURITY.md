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

## Repository settings to verify

Some controls live in GitHub repository settings and cannot be established by files in this repository. A repository administrator should verify the following under **Settings**:

### Actions → General

- Set the default workflow token permission to ** read repository contents**.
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

## Known limitations

- This repository workflow does not currently deploy or publish artifacts.
- The GitHub connector cannot inspect repository secrets or all account-level Actions settings. Their presence and scope must be reviewed in GitHub Settings.
- A read-only token does not prevent malicious code from reading data already present on the runner or sending it over the network. Keep secrets out of quality-check jobs.
- SHA pinning is an important baseline, not a substitute for reviewing upstream action code and release provenance.
