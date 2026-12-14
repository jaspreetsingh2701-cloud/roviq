# M3.1 — Immutable Resume Version History

## What ships

- Creating a resume records its initial snapshot as version 1.
- Every successful save records a new immutable snapshot of the title, schema version, and JSON content.
- The authenticated owner can list versions for a resume.
- Restoring a prior snapshot updates the current draft and records that restored state as a new version. Later snapshots remain available.
- Deleting a resume cascades to its version history.

## API

- `GET /api/resumes/:id/versions` — list snapshots newest first.
- `POST /api/resumes/:id/versions/:versionId/restore` — restore an owned snapshot as a new version.

Both endpoints use the existing Supabase authentication guard and verify resume ownership. Version IDs are scoped to the parent resume.

## Data integrity

- A unique constraint on `(resumeId, version)` prevents duplicate version numbers.
- A foreign key cascades version deletion when the parent resume is deleted.
- The migration backfills existing resumes as version 1.
- Snapshot creation and current-resume writes run in a database transaction.

## Boundaries

This milestone stores resume snapshots, not source-file binary copies. The original private upload remains associated with the resume's content metadata. Version history is not an ATS score history or an audit log of individual keystrokes.
