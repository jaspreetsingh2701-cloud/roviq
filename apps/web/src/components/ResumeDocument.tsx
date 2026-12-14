import type { ReactNode } from 'react';
import type { Resume } from '@roviq/resume-schema';

type Entry = Record<string, unknown>;
type Block = { id: string; section?: string; content: ReactNode; weight: number };

const FIELD_LABELS: Record<string, string> = {
  role: 'Role', position: 'Role', title: 'Title', company: 'Company', employer: 'Company',
  organization: 'Organization', institution: 'Institution', school: 'School', degree: 'Degree',
  location: 'Location', startdate: 'Start date', enddate: 'End date', date: 'Date',
  url: 'Link', issuer: 'Issuer', credential: 'Credential', gpa: 'GPA',
};
const TITLE_KEYS = ['role', 'position', 'title', 'degree', 'name'];
const ORG_KEYS = ['company', 'employer', 'organization', 'institution', 'school', 'issuer'];
const DATE_KEYS = ['date', 'dates', 'startdate', 'enddate', 'duration', 'period'];

function text(value: unknown): string {
  if (value == null || typeof value === 'boolean') return '';
  if (Array.isArray(value)) return value.map(text).filter(Boolean).join(' · ');
  if (typeof value === 'object') return '';
  return String(value).trim();
}
function field(entry: Entry, keys: string[]): string {
  const key = Object.keys(entry).find((candidate) => keys.includes(candidate.toLowerCase().replace(/[ _-]/g, '')));
  return key ? text(entry[key]) : '';
}
function estimate(value: string): number { return Math.max(1, Math.ceil(value.length / 92)); }

function ResumeEntry({ entry }: { entry: Entry }) {
  const title = field(entry, TITLE_KEYS);
  const organization = field(entry, ORG_KEYS);
  const dates = field(entry, DATE_KEYS);
  const ignored = new Set([...TITLE_KEYS, ...ORG_KEYS, ...DATE_KEYS].map((key) => key.toLowerCase()));
  const details = Object.entries(entry).filter(([key, value]) => {
    const normalized = key.toLowerCase().replace(/[ _-]/g, '');
    return text(value) && !ignored.has(normalized) && normalized !== 'id';
  });
  return <article className="resume-document-entry">
    <div className="resume-document-entry__top">
      <div>{title && <h3>{title}</h3>}{organization && <p className="resume-document-entry__org">{organization}</p>}</div>
      {dates && <span className="resume-document-entry__date">{dates}</span>}
    </div>
    {details.map(([key, value]) => {
      const normalized = key.toLowerCase().replace(/[ _-]/g, '');
      const label = FIELD_LABELS[normalized];
      const valueText = text(value);
      if (!valueText) return null;
      if (normalized.includes('description') || normalized.includes('summary')) return <p className="resume-document-entry__description" key={key}>{valueText}</p>;
      if (Array.isArray(value)) return <ul key={key}>{value.map((item, index) => <li key={index}>{text(item)}</li>)}</ul>;
      return <p className="resume-document-entry__detail" key={key}>{label ? <><span>{label}: </span>{valueText}</> : valueText}</p>;
    })}
  </article>;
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
  sections.forEach((section) => section.entries.forEach((entry, index) => {
    const raw = Object.values(entry).map(text).join(' ');
    blocks.push({ id: section.title + index, section: section.title, weight: estimate(raw) + 2, content: <ResumeEntry entry={entry}/> });
  }));

  const pages: Block[][] = [];
  let page: Block[] = [];
  let used = 0;
  const capacity = 46;
  blocks.forEach((block) => {
    if (page.length && used + block.weight > capacity) { pages.push(page); page = []; used = 0; }
    page.push(block); used += Math.min(block.weight, capacity);
  });
  if (page.length || !pages.length) pages.push(page);

  return <div className={`resume-document resume-document--${template}`}>
    {pages.map((pageBlocks, pageIndex) => {
      let activeSection = '';
      return <article className="resume-document-page" key={pageIndex} aria-label={`Resume page ${pageIndex + 1}`}>
        {pageIndex === 0 && <header className="resume-document-header">
          <h1>{resume.basics.name || 'Your name'}</h1>
          <p>{[resume.basics.email, resume.basics.phone, resume.basics.location].filter(Boolean).join(' · ')}</p>
          {resume.basics.links.length > 0 && <p>{resume.basics.links.join(' · ')}</p>}
        </header>}
        {pageBlocks.map((block) => <section className="resume-document-section" key={block.id}>
          {block.section && block.section !== activeSection && <h2>{block.section}</h2>}
          {block.section && (activeSection = block.section)}
          {block.content}
        </section>)}
        <footer className="resume-document-footer"><span>{resume.basics.name || 'Resume'}</span><span>{pageIndex + 1} / {pages.length}</span></footer>
      </article>;
    })}
  </div>;
}
