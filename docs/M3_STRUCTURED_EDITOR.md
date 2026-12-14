# Structured resume editor and live preview

M3.3 replaces routine raw-JSON editing with entry-based forms for experience, education, certifications, projects, and custom sections.

- Add and remove entries in each section.
- Edit extracted primitive fields without rewriting the complete section payload.
- Keep an advanced JSON editor available for uncommon parser fields and schema extensions.
- Render a compact resume preview from the current contact details, summary, skills, and section drafts.
- Preview is local and updates from the current draft; it does not save or modify the canonical master or variant until the user explicitly saves.

Validation is enforced by the shared resume schema when saving. CI remains the merge gate.
