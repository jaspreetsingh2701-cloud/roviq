# Roviq — Features

Roviq is a resume intelligence platform for creating, analysing, and improving ATS-friendly resumes.

> **Product principle:** Roviq uses deterministic, explainable algorithms and traditional document-processing techniques. It does not use AI models or external AI APIs.

## Core Features

| Feature | Description |
|---|---|
| **Resume Upload** | Upload an existing PDF or DOCX resume for analysis. |
| **Resume Parsing** | Extract structured details such as contact information, skills, experience, education, and certifications. |
| **ATS Compatibility Check** | Evaluate document structure, formatting, reading order, and text extraction risks that may affect automated resume parsing. |
| **ATS X-Ray** | Compare the original document with the extracted text and structured profile to show what a parser can read or may miss. |
| **Compatibility Report** | Present an explainable score, findings, severity levels, and the exact document locations that need attention. |
| **Resume Builder** | Create a resume from scratch using guided forms and structured sections. |
| **ATS-Friendly Templates** | Choose from templates tested for readable structure and reliable text extraction. |
| **Live Resume Preview** | Preview changes as resume details and formatting are edited. |
| **PDF and DOCX Export** | Download the completed resume in PDF or Word format. |
| **Job Description Analysis** | Paste or upload a job description and extract its skills, qualifications, and requirements. |
| **Job Match Analysis** | Compare a resume with a job description using keyword, synonym, and contextual rule matching. Show matched, missing, and partially matched requirements with supporting evidence. |
| **Content Quality Check** | Identify issues such as weak action verbs, generic wording, repetition, long sentences, and missing measurable outcomes. |
| **Resume Repair** | Review suggested formatting and content improvements, apply selected changes, and re-run the checks. |
| **Resume Versions** | Save and manage multiple resume versions, including job-specific variants. |
| **Before-and-After Comparison** | Compare scores and findings across resume versions to understand the impact of changes. |

## Trust and Transparency

- **Explainable Results:** Every score and finding must be supported by visible checks and evidence.
- **No AI Dependency:** Parsing, matching, validation, scoring, and recommendations use conventional software techniques—not LLMs or AI APIs.
- **No ATS Guarantees:** Compatibility results indicate potential parsing risks; they do not guarantee how every employer's ATS will process a resume.
- **Separate Scores:** ATS compatibility, job match, and content quality are reported independently. They measure different things.

## Product Scope Notes

- A resume can be ATS-compatible without being a strong match for a particular job.
- Job match measures evidence found in the resume; it must not reward unsupported keyword stuffing.
- Recommendations must help users present their real experience accurately. Roviq must never invent skills, qualifications, or achievements.
- Scanned documents may require OCR. OCR results must be identified as extracted text and treated as potentially less reliable.

