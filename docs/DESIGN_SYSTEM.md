# Roviq design system

Version: 1.0  
Source of truth: `apps/web/src/app/design-system/page.tsx` and the tokens in `apps/web/src/app/globals.css`.

## Brand direction

Roviq should feel clear, calm and confident. Use warm neutral surfaces, forest-green anchors and restrained lime accents. Prefer evidence and clarity over decoration.

## Colour tokens

| Token | Value | Use |
|---|---|---|
| `--color-forest` | `#103C27` | Primary actions, dark brand surfaces |
| `--color-forest-deep` | `#0B2F1E` | Deep contrast surfaces and hover states |
| `--color-ink` | `#17291F` | Main text and headings |
| `--color-ivory` | `#F8F6ED` | Application background |
| `--color-paper` | `#FFFDF7` | Cards and raised surfaces |
| `--color-sage` | `#E1EBD9` | Supporting panels |
| `--color-lime` | `#D8E98A` | Restrained highlights and dark-surface actions |
| `--color-lime-soft` | `#EEF2D4` | Soft accent background |
| `--color-muted` | `#718075` | Secondary text |
| `--color-line` | `#E6E2D5` | Borders and dividers |

Do not introduce default blue or purple primary actions. Reserve semantic red, amber and green for error, warning and success states.

## Typography

- **DM Sans** (`--font-sans`): body copy, navigation, labels, controls and data.
- **Cormorant Garamond** (`--font-display`): editorial headlines and occasional emphasis.
- **IBM Plex Mono** (`--font-mono`): step numbers, metadata, measurements and technical labels.

Keep interface text legible and concise. Use serif typography sparingly.

## Spacing and shape

Use a 4px base spacing scale: 4, 8, 12, 16, 24, 32, 40, 48, 64 and 80px.

Use the documented radii: 8px (small), 14px (medium), 20px (large), 28px (extra-large), and pill (999px). Cards should use paper surfaces, subtle line borders and restrained shadows.

## Components and interaction

- **Primary button:** forest background, paper text, deep-forest hover.
- **Secondary button:** paper/ivory surface, line border, forest text.
- **Accent button:** lime background with forest text; use sparingly.
- **Inputs:** paper surface, line border, forest focus border and visible focus ring.
- **Badges:** compact pill treatment with muted or sage surfaces.
- **Cards:** paper surface, line border, medium/large radius.
- **Progress stepper:** forest active/completed track, muted inactive track, clear labels and keyboard-operable buttons.
- **Loading:** show an explicit status message, spinner/progress treatment and accessible `role="status"` / `aria-live` feedback.

## Workspace workflow

The resume workspace uses four stages:

1. **Upload** — PDF/DOCX selection and parsing feedback.
2. **Review & edit** — parser diagnostics, extracted content and corrections.
3. **Tailor** — job-description matching and content-readiness impact.
4. **Preview & save** — final resume preview, export and save.

Guest progress is stored in the current browser only. Do not imply cloud sync or server persistence for guest drafts. A step is unavailable until a resume has been parsed. Keep navigation and draft state visible throughout the workflow.

## Accessibility and motion

- Maintain visible keyboard focus and semantic labels.
- Use accessible status/error announcements for asynchronous work.
- Respect `prefers-reduced-motion`; animation must never be required to understand progress.
- Do not rely on colour alone to communicate state.
- Preserve responsive layouts and comfortable touch targets.

## Implementation rule

Before adding a new visual pattern, check the live `/design-system` page and this document. Prefer shared tokens and reusable components over one-off colours and utility combinations.
