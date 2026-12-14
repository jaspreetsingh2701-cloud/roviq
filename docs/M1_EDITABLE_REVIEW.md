# M1.6 — Editable Resume Review

## User workflow

1. Create an account or sign in with Supabase Auth.
2. Upload a PDF or DOCX file (20 MB maximum).
3. Extract text and map likely fields using the existing parser and normalizer.
4. Review and edit contact details, summary, skills, experience, education, certifications, projects, and custom sections.
5. Confirm and save the resume.
6. Reopen, update, or delete a saved resume from the workspace.

Extraction remains a suggestion. Low-confidence fields, warnings, and unclassified source blocks stay visible for review.

## Persistence

- Resume JSON and metadata are stored in PostgreSQL through the authenticated NestJS API.
- The original file is uploaded to the private `resume-files` Supabase Storage bucket.
- Object paths use `<auth-user-id>/<resume-id>/<file-name>`.
- Storage RLS policies and API owner filters independently enforce user ownership.
- The browser uses only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Never expose a service-role key.
- The API validates Supabase access tokens and derives the owner ID from the verified user; it never trusts an owner ID from the browser.

## API changes

| Method | Route | Purpose |
|---|---|---|
| PATCH | `/api/resumes/:id` | Update title and/or resume content |

The route uses the same bearer-token guard and owner-scoped query as the other resume endpoints.

## Local setup

1. Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for the web app.
2. Configure `NEXT_PUBLIC_API_URL` (defaults to `http://localhost:4000/api`).
3. Configure `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `DATABASE_URL`, and `DIRECT_URL` for the API.
4. Apply database migrations and run the SQL in `supabase/storage-policies.sql`.
5. Ensure the `resume-files` bucket is private and email/password auth is enabled in Supabase.

For local development, use the repository's root environment file convention and keep real credentials out of Git.

## Current limitations

- Experience, education, certifications, projects, and custom sections are editable as structured JSON arrays. Dedicated field-level section editors are a follow-up.
- Session tokens are currently retained in browser storage for this first authenticated workflow. Before a public production launch, move the web session to an HttpOnly, Secure, SameSite cookie flow (for example, using `@supabase/ssr`) and add CSRF protections where required.
- Scanned-PDF OCR, source-to-field highlighting, and direct download of stored originals are not included.
- The upload-to-save sequence compensates for failed saves by attempting to remove the uploaded object and draft record; production operations should add server-side transactional orchestration and orphan cleanup.

## Acceptance checks

- Unauthenticated API requests are rejected.
- Users can only list, read, update, and delete their own resumes.
- A confirmed draft persists structured content and its original file in private storage.
- A saved draft can be reopened and edited without re-uploading the source file.
- Deleting a resume also removes its stored source file.
