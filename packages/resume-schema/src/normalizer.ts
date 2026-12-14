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
    sourceBlockIds: blocks.map((block) => block.id),
    date: blocks.map((block) => block.text.match(DATE)?.[0]).find(Boolean) ?? '',
    url: blocks.map((block) => block.text.match(URL)?.[0]).find(Boolean) ?? '',
  };
}

function mapExperience(section?: Section): Record<string, unknown>[] {
  const blocks = section?.blocks.filter((block) => cleanText(block.text)) ?? [];

  if (!blocks.length) return [];

  const parts = splitParts(blocks[0].text);
  const evidence = getEvidence(blocks);
  const dates = evidence.date
    ? evidence.date.split(/\s*(?:-|–|—|to)\s*/i)
    : [];

  const description = blocks
    .slice(parts.length > 1 ? 1 : 0)
    .filter((block) => !DATE.test(block.text) && !URL.test(block.text))
    .map((block) => cleanText(block.text).replace(/^[-•*]\s*/, ''))
    .filter(Boolean)
    .join('\n');

  return [
    {
      title: parts[0] ?? '',
      company: parts[1] ?? '',
      location: parts[2] ?? '',
      startDate: dates[0]?.trim() ?? '',
      endDate: dates[1]?.trim() ?? '',
      description,
      ...evidence,
    },
  ];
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
    .sort((a, b) => a.readingOrder - b.readingOrder);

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

  const skills = sections.skills
    ? sections.skills.blocks
        .flatMap((block) => block.text.split(/[,;|•·]+/).map(cleanText))
        .filter(
          (value, index, values) =>
            Boolean(value) &&
            value.length <= 60 &&
            !/[.!?]$/.test(value) &&
            values.findIndex(
              (candidate) => candidate.toLowerCase() === value.toLowerCase(),
            ) === index,
        )
    : [];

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
