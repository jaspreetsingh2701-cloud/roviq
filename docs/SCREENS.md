# Roviq — UX Screens and User Flows

**Status:** Proposed V1 UX specification  
**Product:** Roviq — Resume Intelligence  
**Tagline:** Resumes, refined.

This document translates the approved product, architecture, feature, and user-journey decisions into a practical screen inventory and navigation model. It is the starting point for UX design and frontend implementation; it does not imply that these screens are already implemented.

## 1. UX goals and principles

Roviq should help a person understand what a resume contains, identify measurable risks, make informed improvements, and preserve control over every change.

1. **Evidence before scores:** Every score and finding must be traceable to a check and supporting evidence.
2. **Three independent scores:** ATS Compatibility, Job Match, and Content Quality must not be collapsed into one universal score.
3. **User approval:** Suggested content changes are previews. Never silently rewrite or apply resume content.
4. **Truth preservation:** Never invent skills, qualifications, employment history, metrics, or achievements.
5. **Correctable extraction:** Users must be able to inspect and correct parsed information before analysis.
6. **Version safety:** Meaningful edits create immutable resume versions. Restoring an older version creates a new version.
7. **Privacy clarity:** Users can understand and control source-document retention and resume deletion.
8. **Accessible by default:** Keyboard operation, visible focus, semantic structure, readable contrast, and clear form errors are required.
9. **No AI dependency:** Product behaviour and analysis are deterministic and explainable; no LLM or external AI API is used.
10. **No false promises:** Do not claim compatibility with every ATS or guarantee interviews or job outcomes.

## 2. V1 screen count

The proposed V1 has **13 primary screens** grouped into five product areas. A screen may contain tabs, drawers, confirmation dialogs, and responsive variants; these are not counted as separate primary screens.

| Area | # | Screen | Purpose |
|---|---:|---|---|
| Public and account | 1 | Landing page | Explain Roviq and guide visitors to start |
| Public and account | 2 | Authentication | Sign up, sign in, password reset, and verification |
| Onboarding | 3 | Resume import / start | Upload a supported file or start from scratch |
| Onboarding | 4 | Extraction review | Inspect and correct parsed resume information |
| Workspace | 5 | Dashboard | Central workspace for resumes, variants, and recent analyses |
| Workspace | 6 | Resume editor | Create and edit structured resume content |
| Analysis | 7 | Analysis overview | Present independent scores and prioritised findings |
| Analysis | 8 | ATS X-Ray | Compare original document with extracted content |
| Analysis | 9 | Job description match | Compare resume evidence with job requirements |
| Management | 10 | Version history | Browse, compare, and restore resume versions safely |
| Management | 11 | Templates and export | Preview a layout and export PDF or DOCX |
| Account | 12 | Profile and settings | Manage account and preferences |
| Account | 13 | Privacy and documents | Manage source files, exports, and deletion |

### Screen-count boundaries

- Password reset, email verification, and sign-up/sign-in are flows within the authentication screen area.
- Analysis tabs and finding detail drawers belong to the analysis experience.
- Confirmation dialogs, upload progress, error states, and success messages are interaction states, not separate screens.
- The 13-screen count is a V1 planning baseline. Usability testing may justify combining or splitting screens later.

## 3. Navigation and route proposal

Use Next.js App Router routes with a shared authenticated application shell. Route names are proposals and can be adjusted before implementation.

| Screen | Proposed route |
|---|---|
| Landing page | `/` |
| Authentication | `/auth/sign-in`, `/auth/sign-up`, `/auth/forgot-password` |
| Resume import / start | `/onboarding` |
| Extraction review | `/onboarding/review/[importId]` |
| Dashboard | `/app` |
| Resume editor | `/app/resumes/[resumeId]/edit` |
| Analysis overview | `/app/analyses/[analysisId]` |
| ATS X-Ray | `/app/analyses/[analysisId]/x-ray` |
| Job description match | `/app/jobs/[jobDescriptionId]/match` |
| Version history | `/app/resumes/[resumeId]/versions` |
| Templates and export | `/app/resumes/[resumeId]/export` |
| Profile and settings | `/app/settings/profile` |
| Privacy and documents | `/app/settings/privacy` |

### Authenticated application shell

The authenticated shell should provide:

- **Sidebar:** Dashboard, Resumes, Job matches, and Settings.
- **Top bar:** Current workspace/resume context, primary action, and account menu.
- **Main content:** Page title, contextual actions, and page-specific content.
- **Responsive navigation:** Sidebar becomes a compact drawer or mobile navigation on smaller screens.
- **Breadcrumbs:** Show the user's location in deeper resume and analysis flows.

Do not expose protected resume or document data until the API has verified the authenticated user's identity and ownership of the requested resource.

## 4. Screen specifications and low-fidelity wireframes

The wireframes below describe information hierarchy and key actions, not final visual styling. Use them to agree on layout before building production components.

### 1. Landing page

**Goal:** Explain the product in a few seconds and make the next step obvious.

**Key content**
- Roviq brand and tagline.
- Short explanation of deterministic resume intelligence.
- Primary call to action: **Analyse my resume**.
- Secondary action: **Explore how it works**.
- Feature summaries: ATS checks, job matching, and content quality.
- Trust statement: no AI dependency, evidence-backed findings, and no guaranteed outcomes.
- Footer links for product, privacy, and account access.

**Wireframe**
```text
+------------------------------------------------------+
| ROVIQ                         Features  How it works |
|                                      Sign in  Start  |
+------------------------------------------------------+
|                                                      |
|                  Resumes, refined.                   |
|      Understand. Analyse. Improve. Stay in control.  |
|                                                      |
|                 [ Analyse my resume ]                |
|                                                      |
+------------------------------------------------------+
|       ATS checks   |   Job matching   |   Quality    |
+------------------------------------------------------+
|       How Roviq works       |       Trust & privacy  |
+------------------------------------------------------+
|                         Footer                       |
+------------------------------------------------------+
```

**Primary action:** Start the onboarding flow.  
**Important state:** Signed-in users who visit the landing page can be directed to the dashboard.

### 2. Authentication

**Goal:** Give users a secure, low-friction way to access their workspace.

**Key content**
- Sign-in and sign-up modes.
- Email and password fields.
- Email verification feedback.
- Forgot-password flow.
- Clear validation and authentication errors.
- Google sign-in may be added later; it is not required for V1.

**Wireframe**
```text
+----------------------------------+
|               ROVIQ              |
|                                  |
|        Welcome to Roviq          |
|                                  |
|  Email                           |
|  [__________________________]    |
|  Password                        |
|  [__________________________]    |
|                                  |
|             [ Sign in ]          |
|                                  |
|  Forgot password?                |
|  New to Roviq? Create account    |
+----------------------------------+
```

**Primary action:** Authenticate through Supabase Auth.  
**Security rule:** The frontend session is not proof of resource ownership; the NestJS API must verify the access token and authorise each protected resource.

### 3. Resume import / start

**Goal:** Let users choose the fastest supported way to create a resume workspace.

**Key content**
- Upload existing resume.
- Start from scratch.
- Supported formats: PDF with selectable text and DOCX.
- File size/type guidance based on configured limits.
- Upload progress and clear validation feedback.
- Explain that scanned/image-only PDFs, legacy DOC, and image uploads are unsupported in V1.

**Wireframe**
```text
+------------------------------------------------------+
| Create your resume                                   |
|                                                      |
| +--------------------------------------------------+ |
| |              Upload existing resume              | |
| |                                                  | |
| |           [ Drop PDF or DOCX here ]               | |
| |                 [ Browse files ]                 | |
| +--------------------------------------------------+ |
|                                                      |
|                 or                                   |
|                                                      |
|             [ Start from scratch ]                   |
+------------------------------------------------------+
```

**Primary actions:** Upload a supported document or create a blank structured resume.  
**Failure handling:** Reject unsupported, encrypted, malformed, oversized, or image-only documents with actionable explanations. Do not imply OCR support.

### 4. Extraction review

**Goal:** Let the user verify and correct the structured information extracted from an uploaded file.

**Key content**
- Sections for contact details, summary, skills, experience, education, projects, and certifications.
- Field-level extraction status and warnings.
- Source location/page reference when available.
- Editable fields and a clear distinction between missing and unextractable information.
- Preserve the original source document.

**Wireframe**
```text
+------------------------------------------------------+
| Review extracted details                Step 2 of 2 |
+----------------------+-------------------------------+
| Sections             | Selected section               |
|                      |                               |
| Contact details      | Name       [_______________]  |
| Summary              | Email      [_______________]  |
| Skills               | Phone      [_______________]  |
| Experience           |                               |
| Education            | [ Extraction warning ]       |
| Projects             |                               |
| Certifications       |                               |
+----------------------+-------------------------------+
| [ Back ]                  [ Confirm and continue ]   |
+------------------------------------------------------+
```

**Primary action:** Confirm the corrected structured resume.  
**Important rule:** A parser's failure to extract a field must not be represented as proof that the information is absent from the source.

### 5. Dashboard

**Goal:** Provide a central home for the user's master resume, job-specific variants, and recent work.

**Key content**
- Resume list with master/variant labels.
- Recent analysis activity.
- Last-updated information.
- Quick actions: create resume, import resume, add job description.
- Clear entry points to edit, analyse, view versions, and export.
- Empty state for a first-time user.

**Wireframe**
```text
+------------------------------------------------------+
| ROVIQ                         Search     Account     |
+----------------------+-------------------------------+
| Dashboard            | Your workspace                |
| Resumes              |                               |
| Job matches          | [ Create resume ] [ Upload ]  |
| Settings             |                               |
|                      | +-------------+ +-----------+ |
|                      | | Resumes     | | Analyses  | |
|                      | +-------------+ +-----------+ |
|                      |                               |
|                      | Your resumes                  |
|                      | +---------------------------+ |
|                      | | Master Resume             | |
|                      | | Updated ...  [Open]       | |
|                      | +---------------------------+ |
|                      | | Frontend Engineer variant | |
|                      | | Updated ...  [Open]       | |
|                      | +---------------------------+ |
|                      | Recent analysis activity     |
+----------------------+-------------------------------+
```

**Primary action:** Open a resume or create/import one.  
**Empty state:** Explain the two creation paths rather than showing empty metrics or fabricated scores.

### 6. Resume editor

**Goal:** Let users create and edit structured resume content while seeing how it will appear in the exported document.

**Key content**
- Structured sections: contact details, summary, skills, experience, education, projects, certifications, and custom sections.
- Add, edit, remove, and reorder supported sections.
- Edit and preview modes.
- Save status and validation feedback.
- Actions to analyse, view versions, and export.
- Clear indication of the current master or job-specific variant.

**Wireframe**
```text
+------------------------------------------------------+
| Resume editor     Master Resume     [Analyse] [Save] |
+----------------------+-------------------------------+
| Sections             | Editor / Preview              |
| Contact              |                               |
| Summary              | Name                          |
| Skills               | [_________________________]   |
| Experience           |                               |
| Education            | Professional summary          |
| Projects             | [_________________________]   |
| Certifications       |                               |
|                      | Experience                    |
|                      | [_________________________]   |
+----------------------+-------------------------------+
| [Version history]                 [Preview / Export] |
+------------------------------------------------------+
```

**Primary action:** Save a meaningful change and create a new immutable ResumeVersion.  
**Important rule:** Do not overwrite historical versions. Autosave behaviour and the exact definition of a meaningful version boundary must be finalised during editor design.

### 7. Analysis overview

**Goal:** Explain the resume's current quality and show users what to do next.

**Key content**
- Three separate score areas:
  - ATS Compatibility.
  - Job Match, only when a job description is associated.
  - Content Quality.
- Score breakdowns and rule groups.
- Prioritised findings with severity and evidence.
- Recommended next actions.
- Points Impact estimates based on simulated changes.
- Analysis run metadata: exact resume version and engine/ruleset versions.

**Wireframe**
```text
+------------------------------------------------------+
| Analysis report        Master Resume   Run details   |
+------------------------------------------------------+
| +----------------+ +----------------+ +-------------+|
| | ATS            | | Job Match      | | Content     ||
| |   -- / 100     | |   Not run      | | -- / 100    ||
| +----------------+ +----------------+ +-------------+|
|                                                      |
| Findings                                             |
| [High] Reading order may be incorrect               |
| [Med ] Experience bullets need clearer outcomes     |
| [Info] Contact details extracted                    |
|                                                      |
| Recommended next actions                             |
| [Review ATS X-Ray] [Improve resume] [Add job]        |
+------------------------------------------------------+
```

**Primary action:** Open a finding and review its evidence or navigate to the relevant editor/X-Ray location.  
**Scoring rule:** Scores are Roviq's versioned heuristics, not official scores from any ATS vendor. Do not invent placeholder scores.

### 8. ATS X-Ray

**Goal:** Make extraction and reading-order risks visible by comparing the source document with Roviq's interpretation.

**Key content**
- Original document viewer.
- Extracted text/structured fields.
- Page and location references where available.
- Linked highlighting between source and extracted content.
- Warnings for missing, reordered, clipped, or unextractable content.
- Clear distinction between confirmed issues and possible parsing risks.

**Wireframe**
```text
+------------------------------------------------------+
| ATS X-Ray                         [Back to analysis] |
+------------------------------+-----------------------+
| Original document            | Roviq extraction      |
|                              |                       |
| +--------------------------+ | Name: ...             |
| | Resume page preview      | | Skills: ...           |
| |                          | | Experience: Warning   |
| | Highlighted source area  | | Education: ...        |
| +--------------------------+ |                       |
|                              | [Reading-order risk]  |
+------------------------------+-----------------------+
| Selected finding: explanation, evidence, source page |
+------------------------------------------------------+
```

**Primary action:** Inspect a finding and understand exactly what was extracted or may be at risk.  
**Important rule:** Do not claim that Roviq reproduces every ATS product's behaviour.

### 9. Job description match

**Goal:** Compare one selected resume version with a specific job description using evidence-backed matching.

**Key content**
- Paste or upload job description input (supported input formats and limits to be defined).
- Extracted required and preferred qualifications.
- Resume version selector.
- Matched, partial, and not-found requirement groups.
- Evidence showing where a match came from.
- Option to create an independent job-specific resume variant.

**Wireframe**
```text
+------------------------------------------------------+
| Job description match                                |
+------------------------------------------------------+
| Job title [____________________________________]     |
| Job description                                      |
| [                                                    ]|
| [                                                    ]|
|                                                      |
| Resume version [ Master Resume             v ]       |
|                         [ Analyse job match ]        |
+------------------------------------------------------+
| Requirements                                         |
| Matched       React, TypeScript                      |
| Partial       GraphQL                                |
| Not found     AWS                                    |
|                                                      |
| [View evidence]       [Create job-specific variant]  |
+------------------------------------------------------+
```

**Primary action:** Analyse the selected resume against the job description.  
**Matching rule:** Use exact, curated alias, and validated contextual matching. Related technologies must not be treated as equivalent skills. Never recommend adding a skill the user does not have.

### 10. Version history

**Goal:** Give users confidence that resume changes are traceable and reversible.

**Key content**
- Chronological immutable versions.
- Version creation date and change summary.
- Source of change where available (manual edit, accepted repair, restore).
- Compare two versions.
- Restore an older version by creating a new version from its content.
- Analysis history associated with each exact version.

**Wireframe**
```text
+------------------------------------------------------+
| Version history                 [Compare selected]   |
+------------------------------------------------------+
| [ ] Version 04   Current   Latest changes            |
| [ ] Version 03             Updated experience        |
| [ ] Version 02             Updated skills            |
| [ ] Version 01             Initial import            |
|                                                      |
| Selected version details                             |
| [View resume] [View analysis] [Restore as new]       |
+------------------------------------------------------+
```

**Primary action:** Compare versions or restore content as a new version.  
**Important rule:** Never mutate or delete a historical version as a side effect of restoring it.

### 11. Templates and export

**Goal:** Let users select a supported layout, inspect the result, and download a PDF or DOCX.

**Key content**
- Available versioned templates.
- Template preview using the selected resume data.
- PDF and DOCX export options.
- Export progress and failure feedback.
- Download history/document metadata where appropriate.
- Clear indication that template testing is based on Roviq's own supported test suite, not ATS-vendor certification.

**Wireframe**
```text
+------------------------------------------------------+
| Templates and export                                 |
+------------------------------------------------------+
| Choose a layout                                      |
| +----------------+ +----------------+                |
| | Professional   | | Minimal        |                |
| | [Preview]      | | [Preview]      |                |
| +----------------+ +----------------+                |
| +----------------+ +----------------+                |
| | Modern         | | Compact        |                |
| | [Preview]      | | [Preview]      |                |
| +----------------+ +----------------+                |
|                                                      |
| Export format:  (•) PDF    ( ) DOCX                  |
|                         [ Preview ] [ Export ]       |
+------------------------------------------------------+
```

**Primary action:** Preview, then export the selected resume version.  
**Quality rule:** Validate content preservation, reading order, page breaks, and clipping in generated files.

### 12. Profile and settings

**Goal:** Let users manage account information and basic preferences.

**Key content**
- Account email and profile details.
- Password reset/change entry point.
- Session sign-out.
- Basic preferences such as display settings, if introduced.
- Links to privacy and document management.

**Wireframe**
```text
+------------------------------------------------------+
| Settings                                             |
+----------------------+-------------------------------+
| Profile              | Profile details               |
| Security             |                               |
| Privacy & documents  | Email      [______________]   |
|                      | Name       [______________]   |
|                      |                               |
|                      | [ Save changes ]              |
|                      |                               |
|                      | Security                      |
|                      | [ Reset password ]            |
|                      | [ Sign out ]                 |
+----------------------+-------------------------------+
```

**Primary action:** Save account settings or manage authentication.

### 13. Privacy and documents

**Goal:** Make source-file retention, generated exports, and deletion understandable and user-controlled.

**Key content**
- Uploaded source documents and generated exports.
- File type, upload/export date, and associated resume.
- Delete source document independently from structured resume data.
- Delete an entire resume and its associated versions, findings, documents, and variants according to the confirmed deletion policy.
- Explain backup retention and that backup expiry may differ from immediate live-system deletion.
- Clear confirmation before destructive actions.

**Wireframe**
```text
+------------------------------------------------------+
| Privacy and documents                                |
+------------------------------------------------------+
| Source documents                                     |
| Resume-original.pdf       Uploaded ...  [Delete]    |
|                                                      |
| Generated exports                                    |
| Resume-final.docx          Exported ...  [Download]  |
|                                                      |
| Data controls                                        |
| [ Delete source document ]                           |
| [ Delete entire resume workspace ]                   |
|                                                      |
| Retention and backup information                     |
+------------------------------------------------------+
```

**Primary action:** Manage files or initiate a clearly explained deletion flow.  
**Important rule:** Source-document deletion and full resume deletion are separate actions. Require explicit confirmation and enforce ownership in the API.

## 5. End-to-end user flows

### 5.1 First-time user: upload and analyse

1. Visitor opens the landing page.
2. Visitor signs up or signs in.
3. User enters the dashboard/onboarding flow.
4. User chooses upload or start from scratch.
5. For upload, the API validates the file type, signature, size, and supported document constraints.
6. The original file is stored privately.
7. The parser extracts text/layout and produces structured resume data.
8. User reviews and corrects extracted details.
9. Roviq saves the structured resume and an immutable initial version.
10. ATS Compatibility and Content Quality analysis run independently.
11. The user sees the analysis overview, findings, evidence, and next actions.
12. User inspects ATS X-Ray or edits the resume.
13. Accepted changes create a new immutable version.
14. User reruns analysis and compares results.
15. User previews and exports PDF or DOCX.

```mermaid
flowchart TD
    A[Landing page] --> B[Sign up / Sign in]
    B --> C[Dashboard / onboarding]
    C --> D{Choose creation method}
    D -->|Upload| E[Validate PDF or DOCX]
    D -->|Start from scratch| J[Structured resume editor]
    E --> F{Supported and valid?}
    F -->|No| G[Explain error and allow retry]
    G --> E
    F -->|Yes| H[Private storage and parsing]
    H --> I[Extraction review and correction]
    I --> K[Save initial ResumeVersion]
    J --> K
    K --> L[ATS and Content Quality analysis]
    L --> M[Analysis overview and findings]
    M --> N[Inspect X-Ray or edit]
    N --> O[User reviews proposed changes]
    O --> P[Create new immutable version]
    P --> Q[Re-analyse and compare]
    Q --> R[Preview and export PDF / DOCX]
```

### 5.2 Returning user: improve an existing resume

1. User signs in and opens the dashboard.
2. User selects the master resume or a job-specific variant.
3. User opens the latest analysis or starts a new run.
4. User reviews findings and evidence.
5. User selects a recommendation.
6. Roviq previews the proposed change and simulates affected rules to estimate Points Impact.
7. User accepts, edits, or rejects the proposal.
8. Accepted changes create a new immutable version.
9. Roviq reruns affected analysis rules and shows the new result.
10. User compares versions and exports when ready.

### 5.3 Job-specific journey

1. User opens a resume and adds a job description.
2. Roviq extracts required and preferred qualifications.
3. User reviews the extracted requirements.
4. User selects the resume version to compare.
5. Job Match runs using exact, curated-alias, and validated contextual matching.
6. Results show matched, partial, and not-found requirements with evidence.
7. User may create an independent job-specific variant.
8. User edits only truthful, supported resume content.
9. Roviq creates a new version and reruns relevant checks.
10. User previews and exports the tailored resume.

```mermaid
flowchart TD
    A[Open resume workspace] --> B[Add job description]
    B --> C[Extract requirements]
    C --> D[Review requirements]
    D --> E[Select resume version]
    E --> F[Run Job Match]
    F --> G[Matched / Partial / Not found]
    G --> H{Create a tailored variant?}
    H -->|No| I[Review evidence]
    H -->|Yes| J[Create independent variant]
    J --> K[Edit truthful resume content]
    K --> L[Create new immutable version]
    L --> M[Re-run analysis]
    M --> N[Preview and export]
```

### 5.4 Deletion journey

**Delete source document only**
1. User opens Privacy and documents.
2. User selects a source document and chooses delete.
3. Roviq explains that the original file will be deleted while structured resume data and existing analysis may remain.
4. User confirms.
5. API verifies ownership and deletes the private storage object and associated metadata as defined by the retention policy.

**Delete entire resume**
1. User selects a resume workspace and chooses delete.
2. Roviq explains the impact on variants, versions, documents, analysis runs, and findings.
3. User confirms explicitly.
4. API verifies ownership and executes the documented deletion policy.
5. UI confirms completion and returns the user to the dashboard.

Backup copies may remain until the documented backup expiry period. The UI must not claim immediate erasure from backups unless the underlying policy guarantees it.

## 6. Shared components

Build reusable components rather than implementing each screen independently.

| Component | Responsibility |
|---|---|
| AppShell | Authenticated page layout and responsive navigation |
| Sidebar / MobileNav | Primary application navigation |
| TopBar | Page context, global actions, and account menu |
| PageHeader | Page title, description, and contextual actions |
| ResumeCard | Resume identity, master/variant status, and actions |
| ScoreCard | One independent score with label and explanation |
| ScoreBreakdown | Rule groups and their contributions |
| FindingCard | Severity, rule, evidence summary, and next action |
| EvidencePanel | Source evidence and document location |
| FileDropzone | Supported file selection and upload feedback |
| ExtractionField | Parsed value, confidence/status, and correction control |
| ResumeSectionEditor | Structured section editing |
| VersionTimeline | Immutable version history |
| VersionDiff | Comparison between two versions |
| DocumentPreview | Source/export preview |
| TemplateCard | Template preview and selection |
| ConfirmDialog | Explicit confirmation for destructive actions |
| EmptyState | Helpful first-use or no-results state |
| ErrorState | Recoverable error and next step |
| LoadingState | Progress feedback for async operations |
| Toast / InlineAlert | Non-blocking success and error feedback |

Component APIs and visual variants should be documented as they are implemented. Use the shared design system and accessible primitives rather than duplicating markup.

## 7. Required screen states

Every data-driven screen must be designed for more than its ideal populated state.

| State | Expected behaviour |
|---|---|
| Initial / empty | Explain what belongs here and provide one useful next action |
| Loading | Show progress without implying completion |
| Success | Confirm what happened and provide the next action |
| Validation error | Identify the field/file issue and explain how to fix it |
| Recoverable failure | Preserve user input where possible and allow retry |
| Unsupported input | Explain the V1 limitation; do not silently discard the file |
| No analysis yet | Offer the relevant analysis action without showing fake scores |
| Partial extraction | Identify uncertain/unextractable fields and allow correction |
| No job description | Keep Job Match clearly optional and explain how to add a JD |
| Permission denied | Avoid exposing whether another user's resource exists |
| Empty search/filter | Explain that no items match and provide a reset action |
| Destructive confirmation | Explain scope, consequences, and irreversibility before proceeding |

## 8. Responsive behaviour

Design desktop first for complex editing and side-by-side analysis, but make core journeys usable on tablet and mobile.

- **Desktop:** Persistent sidebar, multi-column dashboard, side-by-side editor/preview, and split-pane ATS X-Ray.
- **Tablet:** Collapsible sidebar, narrower content columns, and switchable editor/preview panes.
- **Mobile:** Compact navigation, single-column cards, stacked forms, and tabs or toggles instead of side-by-side document panes.
- Do not hide critical warnings, score explanations, evidence, or destructive-action details on small screens.
- Tables should become readable stacked rows or horizontally scrollable regions with clear labels.
- Ensure upload, review, analysis, and export can be completed without a desktop-only interaction.

Exact breakpoints and responsive component behaviour should be selected during visual design and validated in browser tests.

## 9. Accessibility and interaction requirements

- Use semantic landmarks, headings, labels, buttons, and form controls.
- All functionality must be keyboard accessible.
- Maintain visible focus indicators and logical focus order.
- Dialogs must manage focus, support Escape where safe, and return focus to the trigger.
- Do not communicate severity or status using colour alone; include text and/or icons.
- Provide accessible names for icon-only controls.
- Associate field errors and help text with their inputs.
- Announce upload, save, and analysis status changes to assistive technology.
- Respect reduced-motion preferences.
- Maintain readable contrast and avoid relying on tiny text for important warnings.
- Use confirmation for destructive operations and avoid ambiguous action labels.

## 10. Product and engineering rules that affect the UI

1. **Analysis provenance:** Every report must identify the exact ResumeVersion and relevant engine, scoring-ruleset, and dictionary versions.
2. **Separate score semantics:** ATS Compatibility, Job Match, and Content Quality are distinct. Job Match requires a selected job description.
3. **Points Impact:** Estimate impact by simulating the proposed change and rerunning affected rules. Do not show fixed reward promises or double-count overlapping findings.
4. **Evidence:** Findings should show rule ID/version, severity, description, evidence, document location, recommendation, and optional confidence/impact details.
5. **Matching:** Related technologies are not automatically equivalent skills. Avoid substring false positives and keyword-stuffing rewards.
6. **Resume integrity:** Never invent or silently add qualifications, skills, metrics, or achievements.
7. **Versioning:** Each meaningful edit produces a new immutable snapshot. Restoring an old snapshot creates another new version.
8. **File handling:** V1 accepts selectable-text PDF and DOCX only. Scanned/image-only PDFs, OCR, legacy DOC, and image imports are out of scope.
9. **Privacy:** Original documents and exports live in private storage. Protected operations must be authorised by the API.
10. **Deletion:** Source-document deletion is distinct from full resume deletion. Explain backup expiry accurately.
11. **ATS language:** Describe Roviq's own supported checks; never imply certification by an ATS vendor or universal ATS compatibility.
12. **No AI:** All product behaviour remains deterministic and explainable without LLMs or external AI APIs.

## 11. Delivery by milestone

Do not implement all 13 screens at once. Follow the engineering roadmap and build the user experience as the underlying capabilities become reliable.

| Milestone | UX deliverables |
|---|---|
| M0 — Foundation | App shell, route skeleton, navigation conventions, basic responsive layout |
| M1 — Parsing | Resume import, upload feedback, extraction review, initial dashboard |
| M2 — ATS Analysis | Analysis overview, finding details, score breakdown, ATS X-Ray |
| M3 — Builder | Resume editor, version history, templates, preview, PDF/DOCX export |
| M4 — Job Matching | Job description input, requirements review, Job Match report, variant entry point |
| M5 — Improvement | Repair review, Points Impact presentation, version comparison, re-analysis |
| M6 — Differentiators | Regression feedback, privacy scanner, advanced privacy/document controls |

A screen is not complete when only its happy-path layout exists. Its loading, empty, error, validation, permission, and responsive states must also be tested.

## 12. Open UX decisions

These are intentionally not treated as settled requirements:

- Whether the editor uses autosave, explicit save, or a hybrid approach.
- What constitutes a meaningful edit/version boundary.
- Whether the source document and extracted text are shown in a synchronised split pane on all screen sizes.
- The exact supported JD input formats and size limits.
- Whether template selection happens before or after content editing.
- The precise deletion confirmation wording and backup-retention disclosure.
- Final navigation labels, visual identity, typography, colour tokens, and breakpoints.
- Whether analysis runs synchronously for the first release or use a background job workflow.

Resolve these decisions during UX refinement and technical design. Do not let the wireframes silently decide backend architecture.

## 13. Definition of UX readiness

Before implementation of a screen begins, confirm:

- [ ] Its purpose and primary action are clear.
- [ ] Its route and navigation entry are defined.
- [ ] Required data and API interactions are identified.
- [ ] Empty, loading, success, validation, and error states are specified.
- [ ] Permission and ownership behaviour is clear.
- [ ] Keyboard and screen-reader interactions are considered.
- [ ] Desktop, tablet, and mobile behaviour is described.
- [ ] Destructive actions have explicit confirmation.
- [ ] The screen respects Roviq's scoring, evidence, privacy, and no-fabrication principles.
- [ ] Acceptance criteria and relevant tests are written.

---

**Document relationship:** This UX specification complements [FEATURES.md](FEATURES.md), [JOURNEY.md](JOURNEY.md), [ARCHITECTURE.md](ARCHITECTURE.md), [SCHEMA.md](SCHEMA.md), [EVALUATION_ENGINES.md](EVALUATION_ENGINES.md), and [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md). If a wireframe appears to conflict with an approved product or architecture decision, the approved decision takes precedence and the UX specification should be updated.
