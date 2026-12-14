import type { Resume } from '@roviq/resume-schema';

export const ATS_ANALYSIS_VERSION = '1.0.0' as const;

export type AtsFindingSeverity = 'high' | 'medium' | 'low';
export type AtsScoreBand = 'strong' | 'competitive' | 'developing' | 'needs-work';

export interface AtsFinding {
  readonly code: string;
  readonly category: string;
  readonly severity: AtsFindingSeverity;
  readonly pointsImpact: number;
  readonly title: string;
  readonly explanation: string;
  readonly recommendation: string;
  readonly evidence: readonly string[];
}

export interface AtsScoreDimension {
  readonly id: string;
  readonly label: string;
  readonly score: number;
  readonly maxScore: number;
}

export interface AtsAnalysis {
  readonly analysisVersion: typeof ATS_ANALYSIS_VERSION;
  readonly scoreType: 'content-readiness';
  readonly score: number;
  readonly maxScore: 100;
  readonly band: AtsScoreBand;
  readonly dimensions: readonly AtsScoreDimension[];
  readonly findings: readonly AtsFinding[];
  readonly limitations: readonly string[];
}

interface Check {
  readonly code: string;
  readonly category: string;
  readonly points: number;
  readonly passed: boolean;
  readonly severity: AtsFindingSeverity;
  readonly title: string;
  readonly explanation: string;
  readonly recommendation: string;
  readonly evidence: readonly string[];
}

type SectionRecord = Record<string, unknown>;

const PLACEHOLDER_PATTERN = /\b(?:lorem ipsum|your name|company name|job title|insert here|to be added|tbd)\b/i;
const QUANTIFIED_PATTERN = /(?:\b\d+(?:\.\d+)?\s*(?:%|percent|x|k|m|million|billion)?\b|[$₹€£]\s?\d)/i;

function asRecord(value: unknown): SectionRecord | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as SectionRecord)
    : undefined;
}

function readText(record: SectionRecord | undefined, key: string): string {
  const value = record?.[key];
  return typeof value === 'string' ? value.trim() : '';
}

function sectionText(records: readonly Record<string, unknown>[]): string {
  return records
    .map((record) => Object.values(record).filter((value): value is string => typeof value === 'string').join(' '))
    .join(' ');
}

function createCheck(
  code: string,
  category: string,
  points: number,
  passed: boolean,
  title: string,
  explanation: string,
  recommendation: string,
  evidence: readonly string[] = [],
): Check {
  return {
    code,
    category,
    points,
    passed,
    severity: points >= 7 ? 'high' : points >= 4 ? 'medium' : 'low',
    title,
    explanation,
    recommendation,
    evidence,
  };
}

/**
 * Produces a deterministic, content-only resume readiness report.
 * It does not estimate a particular employer's ATS ranking or compare a job description.
 */
export function analyzeResume(resume: Resume): AtsAnalysis {
  const basics = resume.basics;
  const experience = resume.experience.map(asRecord).filter((item): item is SectionRecord => Boolean(item));
  const education = resume.education.map(asRecord).filter((item): item is SectionRecord => Boolean(item));
  const projects = resume.projects.map(asRecord).filter((item): item is SectionRecord => Boolean(item));
  const certifications = resume.certifications.map(asRecord).filter((item): item is SectionRecord => Boolean(item));
  const experienceText = sectionText(experience);
  const experienceNarrative = experience
    .map((item) => [readText(item, 'description'), readText(item, 'summary'), readText(item, 'achievements')].join(' '))
    .join(' ');
  const summary = resume.summary.trim();
  const skills = resume.skills.map((skill) => skill.trim()).filter(Boolean);
  const uniqueSkills = new Set(skills.map((skill) => skill.toLowerCase()));
  const checks: Check[] = [];

  checks.push(
    createCheck('contact.name', 'Contact details', 4, Boolean(basics.name.trim()), 'Add your name', 'A clear name helps identify the candidate.', 'Add your full professional name.', ['basics.name']),
    createCheck('contact.email', 'Contact details', 5, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(basics.email.trim()), 'Add a valid email address', 'The resume does not contain a valid email address.', 'Add an email address you check regularly.', ['basics.email']),
    createCheck('contact.phone', 'Contact details', 3, basics.phone.replace(/\D/g, '').length >= 7, 'Add a reachable phone number', 'A phone number makes the contact section more complete.', 'Add a phone number with its country code where relevant.', ['basics.phone']),
    createCheck('contact.location', 'Contact details', 3, Boolean(basics.location.trim()), 'Add your location', 'A location can help recruiters assess location and relocation fit.', 'Add your city and country; avoid a full street address.', ['basics.location']),
  );

  checks.push(
    createCheck('summary.present', 'Professional summary', 4, Boolean(summary), 'Add a professional summary', 'A short introduction gives readers context before the work history.', 'Write a concise, role-relevant summary using only claims supported by your experience.', ['summary']),
    createCheck('summary.depth', 'Professional summary', 6, summary.length >= 80, 'Strengthen the summary', 'The summary is very short or missing; it may not communicate your profile clearly.', 'Aim for roughly 2–4 concise sentences that describe your role, strengths and relevant scope.', ['summary']),
  );

  checks.push(
    createCheck('skills.minimum', 'Skills', 5, skills.length >= 3, 'Add core skills', 'Fewer than three skills were found.', 'List the technical and professional skills that are relevant to your target roles.', ['skills']),
    createCheck('skills.coverage', 'Skills', 5, skills.length >= 6, 'Broaden the skills section', 'The skills list may not cover enough of your relevant capabilities.', 'Include at least six well-supported skills; avoid keyword stuffing.', ['skills']),
    createCheck('skills.depth', 'Skills', 5, skills.length >= 10, 'Review skills coverage', 'The skills section is relatively small for a broad resume.', 'Add further relevant skills only when your experience supports them.', ['skills']),
  );

  const hasExperience = experience.length > 0;
  const hasRoleDetails = experience.some((item) => Boolean(readText(item, 'title') || readText(item, 'company')));
  const hasDates = experience.some((item) => Boolean(readText(item, 'startDate') || readText(item, 'endDate') || readText(item, 'date')));
  const hasDescriptions = experienceText.replace(/\s+/g, ' ').trim().length >= 120;

  checks.push(
    createCheck('experience.present', 'Work experience', 8, hasExperience, 'Add work experience', 'No work experience entries were found.', 'Add relevant roles, internships or other experience. If you are early-career, use projects to demonstrate practical work.', ['experience']),
    createCheck('experience.context', 'Work experience', 7, hasRoleDetails, 'Identify your roles and organisations', 'Experience entries should identify the role and, where applicable, the organisation.', 'Add a clear job title and employer or client name to each relevant entry.', ['experience[].title', 'experience[].company']),
    createCheck('experience.dates', 'Work experience', 5, hasDates, 'Add employment dates', 'No start or end dates were detected in the experience entries.', 'Add accurate month/year dates where known. Do not guess missing dates.', ['experience[].startDate', 'experience[].endDate']),
    createCheck('experience.detail', 'Work experience', 10, hasDescriptions, 'Add meaningful experience details', 'The work history has little or no descriptive detail.', 'Describe responsibilities, scope, tools and outcomes in concise bullet points.', ['experience[].description']),
    createCheck('experience.outcomes', 'Work experience', 5, QUANTIFIED_PATTERN.test(experienceNarrative), 'Show measurable outcomes', 'No measurable result or scale was detected in the experience descriptions.', 'Where truthful, quantify impact with scale, time saved, reliability, adoption, revenue or performance measures.', ['experience[].description']),
  );

  const hasEducation = education.length > 0;
  const hasEducationContext = education.some((item) => Boolean(readText(item, 'institution') || readText(item, 'degree')));
  checks.push(
    createCheck('education.present', 'Education', 5, hasEducation, 'Add education', 'No education entries were found.', 'Add relevant education or training. Include only details you can verify.', ['education']),
    createCheck('education.context', 'Education', 5, hasEducationContext, 'Complete education details', 'Education entries should identify an institution or qualification.', 'Add the institution and qualification where applicable.', ['education[].institution', 'education[].degree']),
  );

  checks.push(
    createCheck('supporting.projects', 'Supporting sections', 6, projects.length > 0, 'Show relevant projects', 'No project entries were found.', 'Add relevant projects, open-source work or portfolio examples when they strengthen your candidacy.', ['projects']),
    createCheck('supporting.certifications', 'Supporting sections', 4, certifications.length > 0, 'Add relevant certifications', 'No certification entries were found.', 'Include relevant, current certifications if you have them. This is optional when not applicable.', ['certifications']),
  );

  const allContent = [summary, skills.join(' '), experienceText, sectionText(education), sectionText(projects), sectionText(certifications)].join(' ');
  const hasPlaceholders = PLACEHOLDER_PATTERN.test(allContent);
  const hasDuplicateSkills = uniqueSkills.size !== skills.length;
  checks.push(
    createCheck(
      'quality.placeholders',
      'Content quality',
      3,
      Boolean(allContent.trim()) && !hasPlaceholders,
      hasPlaceholders ? 'Remove placeholder text' : 'Add resume content',
      hasPlaceholders
        ? 'Placeholder wording was found in the resume content.'
        : 'Placeholder quality cannot be assessed until resume content is provided.',
      hasPlaceholders
        ? 'Replace template placeholders with accurate details or remove them.'
        : 'Add accurate resume content before evaluating it for placeholders.',
      ['summary', 'skills', 'experience', 'education', 'projects', 'certifications'],
    ),
    createCheck(
      'quality.duplicate-skills',
      'Content quality',
      2,
      skills.length > 0 && !hasDuplicateSkills,
      hasDuplicateSkills ? 'Remove duplicate skills' : 'Add skills before quality review',
      hasDuplicateSkills
        ? 'The skills list contains repeated entries.'
        : 'Duplicate-skill quality cannot be assessed because no skills were provided.',
      hasDuplicateSkills
        ? 'Keep one consistent entry for each skill.'
        : 'Add relevant skills before evaluating the list for duplicates.',
      ['skills'],
    ),
  );

  const dimensions = new Map<string, AtsScoreDimension>();
  for (const check of checks) {
    const current = dimensions.get(check.category) ?? {
      id: check.category.toLowerCase().replace(/\s+/g, '-'),
      label: check.category,
      score: 0,
      maxScore: 0,
    };
    dimensions.set(check.category, {
      ...current,
      score: current.score + (check.passed ? check.points : 0),
      maxScore: current.maxScore + check.points,
    });
  }

  const score = checks.reduce((total, check) => total + (check.passed ? check.points : 0), 0);
  const band: AtsScoreBand = score >= 85 ? 'strong' : score >= 70 ? 'competitive' : score >= 50 ? 'developing' : 'needs-work';
  const findings = checks
    .filter((check) => !check.passed)
    .map((check) => ({
      code: check.code,
      category: check.category,
      severity: check.severity,
      pointsImpact: check.points,
      title: check.title,
      explanation: check.explanation,
      recommendation: check.recommendation,
      evidence: check.evidence,
    }));

  return {
    analysisVersion: ATS_ANALYSIS_VERSION,
    scoreType: 'content-readiness',
    score,
    maxScore: 100,
    band,
    dimensions: [...dimensions.values()],
    findings,
    limitations: [
      'This is a deterministic content-readiness assessment, not a prediction of an employer ATS ranking or hiring outcome.',
      'No job description is included, so keyword relevance and role-specific matching are not scored.',
      'Visual layout, columns, tables, fonts, headers, footers and reading order are not assessed by this first version.',
      'Rules are a baseline rubric and should be calibrated against a representative, consented resume fixture set.',
    ],
  };
}


export { JD_MATCH_VERSION, matchResumeToJobDescription } from './job-match.js';
export type { JobMatchItem, JobMatchReport, JobMatchStatus, JobRequirementPriority } from './job-match.js';

export { previewAtsPointsImpact } from './points-impact.js';
export type { AtsPointsImpact } from './points-impact.js';
