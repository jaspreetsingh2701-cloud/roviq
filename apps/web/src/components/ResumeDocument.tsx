import type { ReactNode } from 'react';
import type { Resume } from '@roviq/resume-schema';

type Entry = Record<string, unknown>;
type Block = { id: string; section?: string; content: ReactNode; weight: number };

const FIELD_LABELS: Record<string, string> = {
  location: 'Location', startdate: 'Start date', enddate: 'End date', date: 'Date',
  url: 'Link', issuer: 'Issuer', credential: 'Credential', gpa: 'GPA',
};
const TITLE_KEYS = ['role', 'position', 'title', 'degree', 'name'];
const ORG_KEYS = ['company', 'employer', 'organization', 'institution', 'school', 'issuer'];
const DATE_KEYS = ['date', 'dates', 'startdate', 'enddate', 'duration', 'period'];
const normalizeKey = (key: string) => key.toLowerCase().replace(/[ _-]/g, '');

function valueText(value: unknown): string {
  if (value == null || typeof value === 'boolean' || typeof value === 'object' && !Array.isArray(value)) return '';
  if (Array.isArray(value)) return value.map(valueText).filter(Boolean).join(' · ');
  return String(value).trim();
}
function findField(entry: Entry, keys: string[]): string {
  const key = Object.keys(entry).find((candidate) => keys.includes(normalizeKey(candidate)));
  return key ? valueText(entry[key]) : '';
}
function estimate(value: string): number { return Math.max(1, Math.ceil(value.length / 92)); }
function splitLongText(value: string, max = 620): string[] {
  if (value.length <= max) return [value];
  const sentences = value.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let current = '';
  sentences.forEach((sentence) => {
    if (current && (current.length + sentence.length + 1 > max)) { chunks.push(current); current = ''; }
    if (sentence.length > max) {
      const words = sentence.split(/\s+/);
      words.forEach((word) => {
        if (current && current.length + word.length + 1 > max) { chunks.push(current); current = ''; }
        current = current ? current + ' ' + word : word;
      });
    } else current = current ? current + ' ' + sentence : sentence;
  });
  if (current) chunks.push(current);
  return chunks;
}

function entryBlocks(section: string, entry: Entry, index: number): Block[] {
  const title = findField(entry, TITLE_KEYS);
  const organization = findField(entry, ORG_KEYS);
  const dates = findField(entry, DATE_KEYS);
  const reserved = new Set([...TITLE_KEYS, ...ORG_KEYS, ...DATE_KEYS, 'id']);
  const details = Object.entries(entry).filter(([key, value]) => !reserved.has(normalizeKey(key)) && valueText(value));
  const parts: { id: string; content: ReactNode; text: string }[] = [];
  parts.push({
    id: 'heading',
    text: [title, organization, dates].filter(Boolean).join(' '),
    content: <div className="resume-document-entry__top"><div>{title && <h3>{title}</h3>}{organization && <p className="resume-document-entry__org">{organization}</p>}</div>{dates && <span className="resume-document-entry__date">{dates}</span>}</div>,
  });
  details.forEach(([key, value]) => {
    const normalized = normalizeKey(key);
    if (Array.isArray(value)) {
      value.map(valueText).filter(Boolean).forEach((item, partIndex) => parts.push({
        id: key + partIndex, text: item, content: <p className="resume-document-entry__detail">{item}</p>,
      }));
      return;
    }
    const content = valueText(value);
    const chunks = normalized.includes('description') || normalized.includes('summary') ? splitLongText(content) : [content];
    chunks.forEach((chunk, partIndex) => {
      const label = partIndex === 0 ? FIELD_LABELS[normalized] : undefined;
      parts.push({
        id: key + partIndex, text: chunk,
        content: <p className={normalized.includes('description') || normalized.includes('summary') ? 'resume-document-entry__description' : 'resume-document-entry__detail'}>{label && <span>{label}: </span>}{chunk}</p>,
      });
    });
  });
  return parts.map((part, partIndex) => ({
    id: section + index + part.id,
    section,
    weight: estimate(part.text) + (partIndex === 0 ? 2 : 0),
    content: <article className={`resume-document-entry ${partIndex ? 'is-continuation' : ''}`}>{part.content}</article>,
  }));
}

export function ResumeDocument({ resume, template = 'classic' }: { resume: Resume; template?: string }) {
  const sections: { title: string; entries: Entry[] }[] = [
    { title: 'Experience', entries: resume.experience },
    { title: 'Education', entries: resume.education },
    { title: 'Projects', entries: resume.projects },
    { title: 'Certifications', entries: resume.certifications },
    { title: 'Additional information', entries: resume.customSections },
  ];
  const blocks: Block[] = [];
  if (resume.summary.trim()) blocks.push({ id: 'summary', section: 'Profile', weight: estimate(resume.summary), content: <p className="resume-document-summary">{resume.summary}</p> });
  if (resume.skills.length) blocks.push({ id: 'skills', section: 'Skills', weight: Math.max(2, estimate(resume.skills.join(' · '))), content: <p className="resume-document-skills">{resume.skills.join(' · ')}</p> });
  sections.forEach((section) => section.entries.forEach((entry, index) => blocks.push(...entryBlocks(section.title, entry, index))));

  const pages: Block[][] = [];
  let page: Block[] = [];
  let used = 0;
  const capacity = 46;
  blocks.forEach((block) => {
    if (page.length && used + block.weight > capacity) { pages.push(page); page = []; used = 0; }
    page.push(block); used += block.weight;
  });
  if (page.length || !pages.length) pages.push(page);

  return <div className={`resume-document resume-document--${template}`}>
    {pages.map((pageBlocks, pageIndex) => <article className="resume-document-page" key={pageIndex} aria-label={`Resume page ${pageIndex + 1}`}>
      {pageIndex === 0 && <header className="resume-document-header">
        <h1>{resume.basics.name || 'Your name'}</h1>
        <p>{[resume.basics.email, resume.basics.phone, resume.basics.location].filter(Boolean).join(' · ')}</p>
        {resume.basics.links.length > 0 && <p>{resume.basics.links.join(' · ')}</p>}
      </header>}
      {pageBlocks.map((block, blockIndex) => <section className="resume-document-section" key={block.id}>
        {block.section && block.section !== pageBlocks[blockIndex - 1]?.section && <h2>{block.section}</h2>}
        {block.content}
      </section>)}
      <footer className="resume-document-footer"><span>{resume.basics.name || 'Resume'}</span><span>{pageIndex + 1} / {pages.length}</span></footer>
    </article>)}
  </div>;
}
