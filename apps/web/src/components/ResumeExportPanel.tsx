'use client';

import { useState } from 'react';
import { createResumeDocx, type ResumeTemplate } from '@roviq/document-parser/resume-docx-export';
import type { Resume } from '@roviq/resume-schema';
import { ResumeDocument } from '@/components/ResumeDocument';

interface ResumeExportPanelProps { resume: Resume; }
const TEMPLATES: { value: ResumeTemplate; label: string; description: string; note: string }[] = [
  { value: 'classic', label: 'Classic', description: 'A timeless, ATS-friendly layout.', note: 'Single column' },
  { value: 'modern', label: 'Modern', description: 'A restrained accent with clear hierarchy.', note: 'Modern' },
  { value: 'compact', label: 'Compact', description: 'Tighter spacing for detailed experience.', note: 'Space efficient' },
];

export function ResumeExportPanel({ resume }: ResumeExportPanelProps) {
  const [template, setTemplate] = useState<ResumeTemplate>('classic');
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  async function downloadDocx() {
    if (exporting) return;
    setExporting(true); setError('');
    try {
      const bytes = await createResumeDocx(resume, template);
      const buffer = new ArrayBuffer(bytes.byteLength); new Uint8Array(buffer).set(bytes);
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      const safeName = (resume.basics.name || 'resume').trim().replace(/[^a-z0-9-_]+/gi, '-');
      anchor.href = url; anchor.download = `${safeName || 'resume'}-${template}.docx`; anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      setError('The DOCX file could not be generated. Please try again.');
    } finally {
      setExporting(false);
    }
  }

  return <section className="export-workspace" aria-label="Resume templates and export">
    <header className="export-heading">
      <div><p className="workspace-eyebrow">YOUR RESUME</p><h2>Choose your layout</h2><p>Review the document, then export when it looks right.</p></div>
      <span className="export-ats-tag">ATS-friendly formats</span>
    </header>
    <div className="export-layout">
      <aside className="export-controls" aria-label="Template and download options">
        <div className="export-panel-heading"><h3>Templates</h3><span>3 layouts</span></div>
        <div className="export-template-list">
          {TEMPLATES.map((item) => <button key={item.value} type="button" onClick={() => setTemplate(item.value)} aria-pressed={template === item.value} className={`export-template-option ${template === item.value ? 'is-selected' : ''}`}>
            <span className={`template-mini template-mini--${item.value}`} aria-hidden="true"><i/><i/><i/><i/></span>
            <span className="export-template-copy"><strong>{item.label}</strong><small>{item.description}</small><em>{item.note}</em></span>
            <span className="template-radio" aria-hidden="true">{template === item.value ? '✓' : ''}</span>
          </button>)}
        </div>
        <div className="export-downloads">
          <button type="button" className="export-primary-action" onClick={downloadDocx} disabled={exporting}>{exporting ? 'Preparing DOCX…' : 'Download DOCX'}</button>
          <button type="button" className="export-secondary-action" onClick={() => window.print()}>Save as PDF</button>
          <p>PDF uses your browser’s print dialog. DOCX is generated locally.</p>
          {error && <p role="alert" className="export-error">{error}</p>}
        </div>
      </aside>
      <div className="resume-preview-panel">
        <div className="resume-preview-toolbar"><div><strong>PREVIEW</strong><span>A4 document · {template}</span></div><span className="resume-preview-live"><i/> Live</span></div>
        <div className="resume-preview-canvas"><ResumeDocument resume={resume} template={template}/></div>
      </div>
    </div>
    <div id="resume-print-root" className="resume-print-root"><ResumeDocument resume={resume} template={template}/></div>
  </section>;
}
