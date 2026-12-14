# M2.3 — Job Description Matching

## Goal

Compare a resume with a specific job description and show where the resume contains evidence for the role's curated skill and technology requirements.

## Report

- A 0–100 coverage score weighted by required and preferred terms.
- **Matched:** term appears in the resume skills list.
- **Partial:** term appears in summary, experience, projects, education or certifications, but is not listed as a skill.
- **Missing:** no catalog alias was found in the resume.
- Every result includes the resume section paths used as evidence.

## Matching rules

- The engine uses a versioned, curated catalog of common engineering skills, tools and practices, including aliases such as React/React.js, Node.js/NodeJS, PostgreSQL/Postgres and Kubernetes/K8s.
- Terms are only evaluated when they appear in the job description and are present in the catalog.
- Preferred terms receive half the weight of required terms.
- The first implementation is deterministic and runs locally in the browser; it has no model, network or database dependency.

## Guardrails and limitations

- This is catalog coverage, not a prediction of ATS ranking, hiring outcomes or candidate suitability.
- Requirements outside the catalog are not evaluated. An empty result means the description contains no recognized catalog terms, not a 0% candidate fit.
- A missing term does not prove the candidate lacks the capability.
- Narrative mentions are partial evidence and should be reviewed; they do not automatically become skills.
- The catalog and synonym rules need expansion and evaluation against representative job descriptions before broader claims are made.
- The engine never edits the resume or invents skills, experience or qualifications.

## Package

The @roviq/ats-engine package exports matchResumeToJobDescription(resume, jobDescription). The workspace exposes the report alongside the editable resume review.
