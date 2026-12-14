# Master resume and job-specific variants

A resume without a parent is the canonical master. A job-specific variant is a separate resume row linked to that master through `parentResumeId`.

- Creating a variant copies the master's current content into a new, independently editable resume.
- Each variant starts its own immutable version history at version 1.
- Saving or restoring a variant affects only that variant; its role-specific title is preserved.
- Variants can only be created from a master; nested variants are rejected.
- Deleting a master cascades to its variants. Deleting one variant does not affect its master.
- All reads and writes remain scoped to the authenticated owner.

API: `POST /api/resumes/:id/variants` with `{ "title": "Role — Company" }`; `GET /api/resumes/:id/variants`.

Existing resumes are treated as masters because `parentResumeId` defaults to null.
