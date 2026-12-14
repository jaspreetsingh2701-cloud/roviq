'use client';

import { useState } from 'react';
import { createResumeDocx, type ResumeTemplate } from '@roviq/document-parser/resume-docx-export';
import type { Resume } from '@roviq/resume-schema';

interface ResumeExportPanelProps {
  resume: Resume;
}

const TEMPLATE_OPTIONS: { value: ResumeTemplate; label: string; description: string }[] = [
  { value: 'classic', label: 'Classic', description: 'Traditional black-and-white layout.' },
  { value: 'modern', label: 'Modern', description: 'Subtle indigo section accents.' },
  { value: 'compact', label: 'Compact', description: 'Tighter spacing for longer histories.' },
];

function display(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.map(display).filter(Boolean).join(', ');
  if (typeof value === 'object') return Object.entries(value as Record<string, unknown>)
    .map(([key, item]) => {
      const text = display(item);
      return text ? `${key}: ${text}` : '';
    }).filter(Boolean).join('; ');
  return String(value);
}

const SECTIONS = [
  ['experience', 'Experience'],
  ['education', 'Education'],
  ['projects', 'Projects'],
  ['certifications', 'Certifications'],
  ['customSections', 'Additional information'],
] as const;

export function ResumeExportPanel({ resume }: ResumeExportPanelProps) {
  const [template, setTemplate] = useState<ResumeTemplate>('classic');
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  async function downloadDocx() {
    if (exporting) return;
    setExporting(true);
    setError('');
    try {
      const bytes = await createResumeDocx(resume, template);
      const buffer = new ArrayBuffer(bytes.byteLength);
      new Uint8Array(buffer).set(bytes);
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      const safeName = (resume.basics.name || 'resume').trim().replace(/[^a-z0-9-_]+/gi, '-');
      anchor.href = url;
      anchor.download = `${safeName || 'resume'}-${template}.docx`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      setError('The DOCX file could not be generated. Please try again.');
    } finally {
      setExporting(false);
    }
  }

  const templateClass = `resume-print resume-print--${template}`;

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6" aria-label="Resume templates and export">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">M3.4 · Templates & export</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">Choose a resume template</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Single-column, text-first layouts designed to keep your content readable by applicant tracking systems.</p>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">ATS-friendly</span>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {TEMPLATE_OPTIONS.map((option) => (
          <button key={option.value} type="button" onClick={() => setTemplate(option.value)}
            aria-pressed={template === option.value}
            className={`rounded-xl border p-3 text-left transition ${template === option.value ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-200' : 'border-slate-200 hover:border-slate-300'}`}>
            <span className="block text-sm font-semibold">{option.label}</span>
            <span className="mt-1 block text-xs leading-5 text-slate-500">{option.description}</span>
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={downloadDocx} disabled={exporting}
          className="rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60">
          {exporting ? 'Preparing DOCX…' : 'Download DOCX'}
        </button>
        <button type="button" onClick={() => window.print()}
          className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          Save as PDF
        </button>
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-500">PDF uses your browser’s print dialog. Choose “Save as PDF” as the destination. DOCX is generated locally in your browser.</p>
      {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}

      <div id="resume-print-root" className={templateClass}>
        <header className="resume-print__header">
          <h1>{resume.basics.name || 'Your name'}</h1>
          <p>{[resume.basics.email, resume.basics.phone, resume.basics.location].filter(Boolean).join(' | ')}</p>
          {resume.basics.links.length > 0 && <p>{resume.basics.links.join(' | ')}</p>}
        </header>
        {resume.summary.trim() && <section><h2>Professional Summary</h2><p className="resume-print__body">{resume.summary}</p></section>}
        {resume.skills.length > 0 && <section><h2>Skills</h2><p>{resume.skills.join(' · ')}</p></section>}
        {SECTIONS.map(([key, label]) => {
          const entries = resume[key] as Record<string, unknown>[];
          if (!entries.length) return null;
          return <section key={key}><h2>{label}</h2>{entries.map((entry, index) => {
            const fields = Object.entries(entry).map(([field, value]) => [field, display(value)] as const).filter(([, value]) => value);
            const titleKeys = ['role', 'position', 'degree', 'name', 'title'];
            const titleIndex = fields.findIndex(([field]) => titleKeys.includes(field.toLowerCase()));
            const title = titleIndex >= 0 ? fields[titleIndex][1] : '';
            const details = fields.filter((_, fieldIndex) => fieldIndex !== titleIndex);
            return <article key={index}>
              {title && <h3>{title}</h3>}
              {details.map(([field, value]) => <p key={field}><strong>{field.replace(/([A-Z])/g, ' $1')}: </strong>{value}</p>)}
            </article>;
          })}</section>;
        })}
      </div>
    </section>
  );
}
