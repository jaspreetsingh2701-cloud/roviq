import { resumeSchema, type Resume } from './index.js';

export interface ResumeNormalizationBlock {
  readonly id: string;
  readonly text: string;
  readonly kind:
    | 'heading'
    | 'paragraph'
    | 'list-item'
    | 'table-cell'
    | 'header'
    | 'footer'
    | 'unknown';
  readonly readingOrder: number;
  readonly pageNumber: number;
  readonly sourceBlockIds?: readonly string[];
  readonly source?: {
    readonly hyperlinks?: readonly {
      readonly text: string;
      readonly target?: string;
    }[];
  };
}

export interface ResumeNormalizationInput {
  readonly fileName: string;
  readonly blocks: readonly ResumeNormalizationBlock[];
}

export type NormalizedFieldConfidence = 'high' | 'medium' | 'low' | 'not-found';

type NormalizedSection =
  | 'name'
  | 'email'
  | 'phone'
  | 'summary'
  | 'skills'
  | 'experience'
  | 'education'
  | 'certifications'
  | 'projects';

export interface ResumeNormalizationResult {
  readonly resume: Resume;
  readonly confidence: Record<NormalizedSection, NormalizedFieldConfidence>;
  readonly unassignedBlocks: readonly {
    readonly blockId: string;
    readonly text: string;
    readonly reason: 'section_not_supported' | 'ambiguous_content';
  }[];
  readonly warnings: readonly string[];
}

interface Section {
  heading: string;
  blocks: ResumeNormalizationBlock[];
}

const HEADINGS: Record<string, string> = {
  summary: 'summary',
  'professional summary': 'summary',
  profile: 'summary',
  objective: 'summary',
  skills: 'skills',
  'technical skills': 'skills',
  'core skills': 'skills',
  'key skills': 'skills',
  'technical competencies': 'skills',
  experience: 'experience',
  'work experience': 'experience',
  employment: 'experience',
  'professional experience': 'experience',
  education: 'education',
  academic: 'education',
  certifications: 'certifications',
  certificates: 'certifications',
  projects: 'projects',
  'personal projects': 'projects',
};

const SECTION_KEYS = new Set(Object.keys(HEADINGS));

const DATE =
  /\b(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?(?:19|20)\d{2}\s*(?:-|–|—|to)\s*(?:present|current|(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?(?:19|20)\d{2})/i;

const URL = /https?:\/\/[^\s)]+/i;

function cleanText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function headingKey(value: string): string {
  return cleanText(value).replace(/[:：]+$/, '').toLowerCase();
}

function findSection(
  blocks: readonly ResumeNormalizationBlock[],
  target: string,
): Section | undefined {
  let active = false;
  let heading = '';
  const selected: ResumeNormalizationBlock[] = [];

  for (const block of blocks) {
    const key = headingKey(block.text);
    const isHeading = block.kind === 'heading' || SECTION_KEYS.has(key);

    if (isHeading && HEADINGS[key]) {
      if (active) break;

      if (HEADINGS[key] === target) {
        active = true;
        heading = block.text;
      }

      continue;
    }

    if (active) selected.push(block);
  }

  return active ? { heading, blocks: selected } : undefined;
}

function splitParts(value: string): string[] {
  return value
    .split(/\s*[|•]\s*|\s+ at \s+/i)
    .map(cleanText)
    .filter(Boolean);
}

function getEvidence(blocks: readonly ResumeNormalizationBlock[]) {
  return {
    sourceText: blocks
      .map((block) => cleanText(block.text))
      .filter(Boolean)
      .join('\n'),
    sourceBlockIds: [...new Set(blocks.flatMap((block) => block.sourceBlockIds ?? [block.id]))],
    date: blocks.map((block) => block.text.match(DATE)?.[0]).find(Boolean) ?? '',
    url: blocks.map((block) => block.text.match(URL)?.[0]).find(Boolean) ?? '',
  };
}

function mapExperience(section?: Section): Record<string, unknown>[] {
  const blocks = section?.blocks.filter((block) => cleanText(block.text)) ?? [];
  if (!blocks.length) return [];

  // A date range is the strongest repeatable boundary available in a resume.
  // Keep each role's source evidence together instead of flattening all jobs
  // into one description. If a boundary is unclear, preserve it for review.
  const groups: ResumeNormalizationBlock[][] = [];
  let pendingHeader: ResumeNormalizationBlock[] = [];
  let current: ResumeNormalizationBlock[] = [];

  for (const block of blocks) {
    const text = cleanText(block.text);
    const hasDate = DATE.test(text);
    if (hasDate) {
      if (current.length) groups.push(current);
      current = [...pendingHeader, block];
      pendingHeader = [];
    } else if (current.length) {
      current.push(block);
    } else {
      pendingHeader.push(block);
    }
  }
  if (current.length) groups.push(current);
  else if (pendingHeader.length) groups.push(pendingHeader);

  return groups.map((group) => {
    const evidence = getEvidence(group);
    const joined = group.map((block) => cleanText(block.text)).join(' ');
    const dateMatch = joined.match(DATE)?.[0] ?? '';
    const dates = dateMatch ? dateMatch.split(/\s*(?:-|–|—|to)\s*/i) : [];
    const headerBlocks = group.filter((block) => DATE.test(block.text));
    const headerText = headerBlocks.map((block) => cleanText(block.text)).join(' ');
    const firstLine = cleanText(group[0]?.text ?? '');
    const withoutDate = firstLine.replace(DATE, '').replace(/[·|–—-]+$/g, '').trim();
    const parts = splitParts(withoutDate);
    const companyIndex = parts.findIndex((part) => /\b(?:pvt\.?|private|ltd\.?|limited|inc\.?|corp\.?|llp|gmbh|technologies|solutions)\b/i.test(part));
    const title = companyIndex > 0 ? parts.slice(0, companyIndex).join(' · ') : (parts[0] ?? '');
    const company = companyIndex >= 0 ? parts[companyIndex] : (parts[1] ?? '');
    const location = parts.slice(companyIndex >= 0 ? companyIndex + 1 : 2).find((part) =>
      /\b(?:india|delhi|gurugram|gurgaon|noida|bengaluru|bangalore|hyderabad|mumbai|pune|remote|hybrid)\b/i.test(part),
    ) ?? '';
    const description = group
      .filter((block) => block !== group[0] && !DATE.test(block.text) && !URL.test(block.text))
      .map((block) => cleanText(block.text).replace(/^[-•*]\s*/, ''))
      .filter((value) => value.length > 12)
      .join('\n');

    return {
      title,
      company,
      location,
      startDate: dates[0]?.trim() ?? '',
      endDate: dates[1]?.trim() ?? '',
      description,
      ...evidence,
      sourceHeader: headerText,
    };
  }).filter((item) => Boolean(item.title || item.company || item.description));
}

function mapEducation(section?: Section): Record<string, unknown>[] {
  const blocks = section?.blocks.filter((block) => cleanText(block.text)) ?? [];

  if (!blocks.length) return [];

  const parts = splitParts(blocks[0].text);
  const evidence = getEvidence(blocks);
  const remainingText = blocks.slice(1).map((block) => cleanText(block.text)).filter(Boolean);

  return [
    {
      institution: parts[0] ?? '',
      degree: parts[1] ?? remainingText[0] ?? '',
      fieldOfStudy: parts[2] ?? '',
      graduationDate:
        evidence.date ||
        remainingText.find((value) => /\b(?:19|20)\d{2}\b/.test(value)) ||
        '',
      location: parts[3] ?? '',
      ...evidence,
    },
  ];
}

function mapCertifications(section?: Section): Record<string, unknown>[] {
  return (section?.blocks ?? [])
    .filter((block) => cleanText(block.text))
    .map((block) => {
      const parts = splitParts(block.text);
      const evidence = getEvidence([block]);

      return {
        name: parts[0] ?? cleanText(block.text),
        issuer: parts[1] ?? '',
        ...evidence,
      };
    });
}

function mapProjects(section?: Section): Record<string, unknown>[] {
  const blocks = section?.blocks.filter((block) => cleanText(block.text)) ?? [];

  if (!blocks.length) return [];

  const parts = splitParts(blocks[0].text);
  const evidence = getEvidence(blocks);

  const technologies = blocks.flatMap((block) => {
    const match = block.text.match(/(?:technologies|tech stack|tools)\s*:\s*(.+)$/i);

    return match?.[1].split(/[,;|]/).map(cleanText) ?? [];
  });

  const description = blocks
    .slice(1)
    .map((block) => cleanText(block.text).replace(/^[-•*]\s*/, ''))
    .filter(Boolean)
    .join('\n');

  return [
    {
      name: parts[0] ?? '',
      description,
      technologies,
      ...evidence,
    },
  ];
}

/**
 * Maps conservative field candidates and retains original source evidence
 * so users can review and correct extracted values.
 */
export function normalizeResume(
  input: ResumeNormalizationInput,
): ResumeNormalizationResult {
  const blocks = [...input.blocks]
    .filter((block) => cleanText(block.text))
    .sort((a, b) => a.pageNumber - b.pageNumber || a.readingOrder - b.readingOrder);

  const allText = blocks.map((block) => block.text).join('\n');
  const email = allText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? '';
  const phone =
    allText.match(/(?:\+?\d[\d\s().-]{7,}\d)/)?.[0]?.trim() ?? '';

  const nameBlock =
    blocks.find(
      (block) =>
        block.kind === 'heading' && !SECTION_KEYS.has(headingKey(block.text)),
    ) ??
    blocks.find(
      (block) => block.kind !== 'footer' && !/@|https?:\/\//i.test(block.text),
    );

  const name = nameBlock ? cleanText(nameBlock.text) : '';

  const sections = {
    summary: findSection(blocks, 'summary'),
    skills: findSection(blocks, 'skills'),
    experience: findSection(blocks, 'experience'),
    education: findSection(blocks, 'education'),
    certifications: findSection(blocks, 'certifications'),
    projects: findSection(blocks, 'projects'),
  };

  const summary =
    sections.summary?.blocks
      .map((block) => cleanText(block.text))
      .filter(Boolean)
      .join(' ') ?? '';

  const skillCandidates = sections.skills
    ? sections.skills.blocks.flatMap((block) => {
        // Resume skill sections often use labels such as "Languages:" or
        // "Frontend Engineering:". Keep the values, never the category label.
        const text = cleanText(block.text);
        const value = text.includes(':') ? text.slice(text.indexOf(':') + 1) : text;
        return value.split(/[,;|•·]+/).map(cleanText);
      })
    : [];
  const nonSkillPattern = /^(?:develop(?:ed|ing)?|worked|built|contributed|experience|full time|part time|associate consultant|technology|analytics dashboards?|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/i;
  const locationPattern = /\b(?:noida|delhi|gurugram|gurgaon|bengaluru|bangalore|hyderabad|mumbai|pune|india|remote|hybrid)\b/i;
  const skills = skillCandidates
    .filter((value, index, values) =>
      Boolean(value) &&
      value.length <= 45 &&
      !/[.!?]$/.test(value) &&
      !DATE.test(value) &&
      !nonSkillPattern.test(value) &&
      !locationPattern.test(value) &&
      !/\b(?:full time|part time|present|current|19\d{2}|20\d{2})\b/i.test(value) &&
      values.findIndex((candidate) => candidate.toLowerCase() === value.toLowerCase()) === index,
    );

  const links = new Set<string>();

  for (const block of blocks) {
    for (const hyperlink of block.source?.hyperlinks ?? []) {
      if (hyperlink.target && /^https?:\/\//i.test(hyperlink.target)) {
        links.add(hyperlink.target);
      }
    }

    for (const url of block.text.match(/https?:\/\/[^\s)]+/gi) ?? []) {
      links.add(url.replace(/[),.;]+$/, ''));
    }
  }

  const consumedBlockIds = new Set<string>([
    ...(nameBlock ? [nameBlock.id] : []),
    ...blocks
      .filter(
        (block) =>
          (email && block.text.includes(email)) ||
          (phone && block.text.includes(phone)),
      )
      .map((block) => block.id),
    ...Object.values(sections).flatMap((section) =>
      section
        ? [
            ...section.blocks.map((block) => block.id),
            blocks.find((block) => block.text === section.heading)?.id ?? '',
          ]
        : [],
    ),
  ]);

  const unassignedBlocks = blocks
    .filter((block) => !consumedBlockIds.has(block.id))
    .map((block) => ({
      blockId: block.id,
      text: cleanText(block.text),
      reason:
        block.kind === 'unknown'
          ? ('ambiguous_content' as const)
          : ('section_not_supported' as const),
    }));

  const experience = mapExperience(sections.experience);
  const education = mapEducation(sections.education);
  const certifications = mapCertifications(sections.certifications);
  const projects = mapProjects(sections.projects);

  const resume = resumeSchema.parse({
    schemaVersion: '1.0',
    basics: { name, email, phone, links: [...links] },
    summary,
    skills,
    experience,
    education,
    certifications,
    projects,
  });

  const warnings: string[] = [];

  if (!name) warnings.push('No confident name candidate was found.');
  if (!email) warnings.push('No email address was found.');
  if (!phone) warnings.push('No phone number was found.');
  if (unassignedBlocks.length) {
    warnings.push('Some extracted content needs manual classification.');
  }
  if (experience.length || education.length || certifications.length || projects.length) {
    warnings.push(
      'Section fields are best-effort candidates. Review their attached source evidence before using them.',
    );
  }

  return {
    resume,
    confidence: {
      name: !name
        ? 'not-found'
        : nameBlock?.kind === 'heading'
          ? 'high'
          : 'medium',
      email: email ? 'high' : 'not-found',
      phone: phone ? 'medium' : 'not-found',
      summary: summary ? 'medium' : 'not-found',
      skills: skills.length ? 'medium' : 'not-found',
      experience: experience.length ? 'low' : 'not-found',
      education: education.length ? 'low' : 'not-found',
      certifications: certifications.length ? 'low' : 'not-found',
      projects: projects.length ? 'low' : 'not-found',
    },
    unassignedBlocks,
    warnings,
  };
}
