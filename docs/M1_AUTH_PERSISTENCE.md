# M1.5 — Authentication and Resume Persistence

## What this adds

- Supabase Auth bearer-token verification in the NestJS API.
- Authenticated resume create, list, read, and delete endpoints.
- PostgreSQL persistence through Prisma.
- A private `resume-files` Storage bucket with per-user folder policies.

The API uses Supabase's `/auth/v1/user` endpoint to validate access tokens. It does not decode JWTs without verification or trust a user ID supplied by the browser. Resume queries always include the authenticated user's ID.

## API

All routes are prefixed with `/api` and require:

```http
Authorization: Bearer <supabase-access-token>
```

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/resumes` | Create a draft resume |
| GET | `/api/resumes` | List the signed-in user's resumes |
| GET | `/api/resumes/:id` | Read one owned resume |
| PATCH | `/api/resumes/:id` | Update one owned resume title or content |
| DELETE | `/api/resumes/:id` | Delete one owned resume |

Create body:

```json
{
  "title": "My resume",
  "content": {}
}
```

A resume ID belonging to another user is returned as not found. The API never accepts an owner ID from the request body.

## Local setup

1. Configure `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `DATABASE_URL`, and `DIRECT_URL` in the API environment.
2. Apply Prisma migrations with `pnpm --filter @roviq/api db:deploy`.
3. Run `supabase/storage-policies.sql` in the Supabase SQL Editor.
4. Configure the web client with the public Supabase URL and anon key. Never expose a service-role key in browser code.

The Storage bucket is private. Object paths must begin with the authenticated user's UUID, for example `<user-id>/<resume-id>/source.pdf`. Storage policies enforce this boundary independently of the API.

## Scope and next step

This milestone establishes identity, ownership-aware persistence, and private bucket policies. The web workspace uses the public anon key and the signed-in user's access token; the service-role key is never sent to the browser. See [M1_EDITABLE_REVIEW.md](./M1_EDITABLE_REVIEW.md) for the authenticated upload, review, and save workflow.
