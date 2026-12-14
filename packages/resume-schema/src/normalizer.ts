import { resumeSchema, type Resume } from './index.js';

export interface ResumeNormalizationBlock {
  readonly id: string;
  readonly text: string;
  readonly kind: 'heading' | 'paragraph' | 'list-item' | 'table-cell' | 'header' | 'footer' | 'unknown';
  readonly readingOrder: number;
  readonly pageNumber: number;
  readonly source?: {
    readonly hyperlinks?: readonly { readonly text: string; readonly target?: string }[];
  };
}

export interface ResumeNormalizationInput {
  readonly fileName: string;
  readonly blocks: readonly ResumeNormalizationBlock[];
}

export type NormalizedFieldConfidence = 'high' | 'medium' | 'low' | 'not-found';

export interface ResumeNormalizationResult {
  readonly resume: Resume;
  readonly confidence: {
    readonly name: NormalizedFieldConfidence;
    readonly email: NormalizedFieldConfidence;
    readonly phone: NormalizedFieldConfidence;
    readonly summary: NormalizedFieldConfidence;
    readonly skills: NormalizedFieldConfidence;
  };
  readonly unassignedBlocks: readonly {
    readonly blockId: string;
    readonly text: string;
    readonly reason: 'section_not_supported' | 'ambiguous_content';
  }[];
  readonly warnings: readonly string[];
}

interface Section {
  readonly heading: string;
  readonly blocks: ResumeNormalizationBlock[];
}

const SECTION_HEADINGS: Record<string, string> = {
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

const SECTION_KEYS = new Set(Object.keys(SECTION_HEADINGS));

function cleanText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function headingKey(value: string): string {
  return cleanText(value).replace(/[:：]+$/, '').toLowerCase();
}

function splitSkills(blocks: readonly ResumeNormalizationBlock[]): string[] {
  const candidates = blocks.flatMap((block) =>
    block.text.split(/[,;|•·]+/).map(cleanText),
  );
  const seen = new Set<string>();
  return candidates.filter((skill) => {
    if (!skill || skill.length > 60 || /[.!?]$/.test(skill)) return false;
    const key = skill.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function findSection(blocks: readonly ResumeNormalizationBlock[], key: string): Section | undefined {
  let active = false;
  const selected: ResumeNormalizationBlock[] = [];
  let heading = '';

  for (const block of blocks) {
    const normalized = headingKey(block.text);
    const detected = block.kind === 'heading' || SECTION_KEYS.has(normalized);
    if (detected && SECTION_HEADINGS[normalized]) {
      if (active) break;
      if (SECTION_HEADINGS[normalized] === key) {
        active = true;
        heading = block.text;
      }
      continue;
    }
    if (active) selected.push(block);
  }

  return active ? { heading, blocks: selected } : undefined;
}

function confidence(value: string, sourceKind?: ResumeNormalizationBlock['kind']): NormalizedFieldConfidence {
  if (!value) return 'not-found';
  return sourceKind === 'heading' ? 'high' : 'medium';
}

/**
 * Converts extracted text into a conservative, editable resume draft.
 * It only maps fields supported by explicit text patterns and named sections;
 * unsupported sections remain visible as unassigned evidence.
 */
export function normalizeResume(input: ResumeNormalizationInput): ResumeNormalizationResult {
  const blocks = [...input.blocks]
    .filter((block) => cleanText(block.text))
    .sort((a, b) => a.readingOrder - b.readingOrder);
  const allText = blocks.map((block) => block.text).join('\n');

  const email = allText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? '';
  const phone = allText.match(/(?:\+?\d[\d\s().-]{7,}\d)/)?.[0]?.trim() ?? '';
  const nameBlock = blocks.find((block) =>
    block.kind === 'heading' && !SECTION_KEYS.has(headingKey(block.text)),
  ) ?? blocks.find((block) => block.kind !== 'footer' && !/@|https?:\/\//i.test(block.text));
  const name = nameBlock ? cleanText(nameBlock.text) : '';

  const summarySection = findSection(blocks, 'summary');
  const skillsSection = findSection(blocks, 'skills');
  const summary = summarySection
    ? summarySection.blocks.map((block) => cleanText(block.text)).filter(Boolean).join(' ')
    : '';
  const skills = skillsSection ? splitSkills(skillsSection.blocks) : [];

  const links = new Set<string>();
  for (const block of blocks) {
    for (const hyperlink of block.source?.hyperlinks ?? []) {
      if (hyperlink.target && /^https?:\/\//i.test(hyperlink.target)) links.add(hyperlink.target);
    }
    for (const match of block.text.match(/https?:\/\/[^\s)]+/gi) ?? []) links.add(match.replace(/[),.;]+$/, ''));
  }

  const consumed = new Set<string>([
    ...(nameBlock ? [nameBlock.id] : []),
    ...blocks.filter((block) => email && block.text.includes(email)).map((block) => block.id),
    ...blocks.filter((block) => phone && block.text.includes(phone)).map((block) => block.id),
    ...(summarySection?.blocks.map((block) => block.id) ?? []),
    ...(skillsSection?.blocks.map((block) => block.id) ?? []),
    ...(summarySection ? [blocks.find((block) => block.text === summarySection.heading)?.id ?? ''] : []),
    ...(skillsSection ? [blocks.find((block) => block.text === skillsSection.heading)?.id ?? ''] : []),
  ]);

  const unsupportedKeys = ['experience', 'education', 'certifications', 'projects'] as const;
  const unsupportedSections = unsupportedKeys.flatMap((key) => {
    const section = findSection(blocks, key);
    return section ? section.blocks.map((block) => block.id) : [];
  });
  for (const id of unsupportedSections) consumed.add(id);

  const unassignedBlocks = blocks
    .filter((block) => !consumed.has(block.id))
    .map((block) => ({
      blockId: block.id,
      text: cleanText(block.text),
      reason: block.kind === 'unknown' ? 'ambiguous_content' as const : 'section_not_supported' as const,
    }));

  const resume = resumeSchema.parse({
    schemaVersion: '1.0',
    basics: { name, email, phone, links: [...links] },
    summary,
    skills,
  });

  const warnings: string[] = [];
  if (!name) warnings.push('No confident name candidate was found.');
  if (!email) warnings.push('No email address was found.');
  if (!phone) warnings.push('No phone number was found.');
  if (unsupportedSections.length) warnings.push('Experience, education, certifications, and projects are preserved as evidence but are not yet structured.');
  if (unassignedBlocks.length) warnings.push('Some extracted content needs manual classification.');

  return {
    resume,
    confidence: {
      name: confidence(name, nameBlock?.kind),
      email: email ? 'high' : 'not-found',
      phone: phone ? 'medium' : 'not-found',
      summary: summary ? 'medium' : 'not-found',
      skills: skills.length ? 'medium' : 'not-found',
    },
    unassignedBlocks,
    warnings,
  };
}
