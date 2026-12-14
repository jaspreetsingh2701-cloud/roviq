'use client';

import { useState, type CSSProperties } from 'react';
import { createResumeDocx, type ResumeTemplate } from '@roviq/document-parser/resume-docx-export';
import type { Resume } from '@roviq/resume-schema';

interface ResumeExportPanelProps { resume: Resume; }
const TEMPLATE_OPTIONS: { value: ResumeTemplate; label: string; description: string; tone: string }[] = [
  { value: 'classic', label: 'Classic', description: 'A familiar, ATS-friendly single column.', tone: 'classic' },
  { value: 'modern', label: 'Modern', description: 'A subtle accent for a contemporary feel.', tone: 'modern' },
  { value: 'compact', label: 'Compact', description: 'More room for detailed work histories.', tone: 'compact' },
];
const SECTIONS = [
  ['experience', 'Experience'], ['education', 'Education'], ['projects', 'Projects'],
  ['certifications', 'Certifications'], ['customSections', 'Additional information'],
] as const;
function display(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.map(display).filter(Boolean).join(', ');
  if (typeof value === 'object') return Object.entries(value as Record<string, unknown>).map(([key,item]) => {
    const text = display(item); return text ? `${key}: ${text}` : '';
  }).filter(Boolean).join('; ');
  return String(value);
}
export function ResumeExportPanel({ resume }: ResumeExportPanelProps) {
  const [template,setTemplate] = useState<ResumeTemplate>('classic');
  const [exporting,setExporting] = useState(false);
  const [error,setError] = useState('');
  const entries = SECTIONS.flatMap(([key,label]) => {
    const values = resume[key] as Record<string,unknown>[];
    return values.length ? [{label,values}] : [];
  });
  const [zoom,setZoom] = useState(85);
  async function downloadDocx() {
    if (exporting) return;
    setExporting(true); setError('');
    try {
      const bytes = await createResumeDocx(resume,template);
      const buffer = new ArrayBuffer(bytes.byteLength); new Uint8Array(buffer).set(bytes);
      const blob = new Blob([buffer],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
      const url = URL.createObjectURL(blob); const anchor = document.createElement('a');
      const safeName = (resume.basics.name || 'resume').trim().replace(/[^a-z0-9-_]+/gi,'-');
      anchor.href=url; anchor.download=`${safeName || 'resume'}-${template}.docx`; anchor.click(); URL.revokeObjectURL(url);
    } catch { setError('The DOCX file could not be generated. Please try again.'); }
    finally { setExporting(false); }
  }

  return <section className="export-workspace" aria-label="Resume templates and export">
    <div className="export-heading"><div><p className="workspace-eyebrow">FINAL STEP</p><h2>Make it presentation-ready</h2><p>Choose a layout, review the page preview, then download your file.</p></div><span className="export-ats-tag">ATS-conscious layouts</span></div>
    <div className="export-layout">
      <div className="export-controls">
        <h3>Choose a template</h3><p className="export-help">All three options keep the content text-first and easy to scan.</p>
        <div className="export-template-list">{TEMPLATE_OPTIONS.map(option=><button key={option.value} type="button" onClick={()=>setTemplate(option.value)} aria-pressed={template===option.value} className={`export-template-option ${template===option.value?'is-selected':''}`}><span className={`template-mini template-mini--${option.tone}`}><i/><i/><i/><i/></span><span><strong>{option.label}</strong><small>{option.description}</small></span><span className="template-radio">{template===option.value?'✓':''}</span></button>)}</div>
        <div className="export-actions"><button type="button" onClick={downloadDocx} disabled={exporting}>{exporting?'Preparing file…':'Download DOCX'}</button><button type="button" onClick={()=>window.print()}>Save as PDF</button></div>
        <p className="export-footnote">PDF opens your browser’s print dialog. DOCX is generated locally in your browser.</p>
        {error&&<p role="alert" className="export-error">{error}</p>}
      </div>
      <div className="resume-preview-stage">
        <div className="resume-preview-toolbar">
          <div><strong>DOCUMENT PREVIEW</strong><small>A4 · {template}</small></div>
          <div className="resume-zoom-controls"><button type="button" aria-label="Zoom out" onClick={() => setZoom((value) => Math.max(70, value - 5))} disabled={zoom <= 70}>−</button><span>{zoom}%</span><button type="button" aria-label="Zoom in" onClick={() => setZoom((value) => Math.min(100, value + 5))} disabled={zoom >= 100}>+</button></div>
        </div>
        <article style={{'--resume-zoom': zoom / 100} as CSSProperties} className={`resume-live-page resume-live-page--${template}`}>
          <header><h1>{resume.basics.name||'Your name'}</h1><p>{[resume.basics.email,resume.basics.phone,resume.basics.location].filter(Boolean).join(' · ')}</p>{resume.basics.links.length>0&&<p>{resume.basics.links.join(' · ')}</p>}</header>
          {resume.summary.trim()&&<section><h4>PROFILE</h4><p>{resume.summary}</p></section>}
          {resume.skills.length>0&&<section><h4>SKILLS</h4><p>{resume.skills.join(' · ')}</p></section>}
          {entries.map(group=><section key={group.label}><h4>{group.label.toUpperCase()}</h4>{group.values.map((entry,index)=>{const fields=Object.entries(entry).map(([field,value])=>[field,display(value)] as const).filter(([,value])=>value);const titleKeys=['role','position','degree','name','title'];const titleIndex=fields.findIndex(([field])=>titleKeys.includes(field.toLowerCase()));return <div className="resume-live-entry" key={index}>{titleIndex>=0&&<strong>{fields[titleIndex][1]}</strong>}{fields.filter((_,i)=>i!==titleIndex).map(([field,value])=><p key={field}>{field.replace(/([A-Z])/g,' $1')}: {value}</p>)}</div>})}</section>)}
        </article>
      </div>
    </div>
    <div id="resume-print-root" className={`resume-print resume-print--${template}`}>
      <header className="resume-print__header"><h1>{resume.basics.name||'Your name'}</h1><p>{[resume.basics.email,resume.basics.phone,resume.basics.location].filter(Boolean).join(' | ')}</p>{resume.basics.links.length>0&&<p>{resume.basics.links.join(' | ')}</p>}</header>
      {resume.summary.trim()&&<section><h2>Professional Summary</h2><p className="resume-print__body">{resume.summary}</p></section>}
      {resume.skills.length>0&&<section><h2>Skills</h2><p>{resume.skills.join(' · ')}</p></section>}
      {SECTIONS.map(([key,label])=>{const values=resume[key] as Record<string,unknown>[];if(!values.length)return null;return <section key={key}><h2>{label}</h2>{values.map((entry,index)=>{const fields=Object.entries(entry).map(([field,value])=>[field,display(value)] as const).filter(([,value])=>value);const titleIndex=fields.findIndex(([field])=>['role','position','degree','name','title'].includes(field.toLowerCase()));return <article key={index}>{titleIndex>=0&&<h3>{fields[titleIndex][1]}</h3>}{fields.filter((_,i)=>i!==titleIndex).map(([field,value])=><p key={field}><strong>{field.replace(/([A-Z])/g,' $1')}: </strong>{value}</p>)}</article>})}</section>})}
    </div>
  </section>;
}
