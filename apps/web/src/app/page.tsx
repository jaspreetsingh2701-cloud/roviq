'use client';

import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';

interface ParseResult {
  file: { name: string; format: 'pdf' | 'docx'; pageCount: number };
  parser: { name: string; version: string };
  extractedText: string;
  pages: { pageNumber: number; text: string; blocks: number }[];
  resume: {
    basics: { name: string; email: string; phone: string; links: string[] };
    summary: string;
    skills: string[];
  };
  confidence: Record<string, 'high' | 'medium' | 'low' | 'not-found'>;
  unassignedBlocks: { blockId: string; text: string; reason: string }[];
  warnings: string[];
}

const MAX_FILE_SIZE = 20 * 1024 * 1024;

function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function HomePage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ParseResult | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  function chooseFile(next: File | undefined) {
    setError('');
    setResult(null);
    if (!next) return;
    const extension = next.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'docx'].includes(extension ?? '')) {
      setFile(null);
      setError('Choose a PDF or DOCX file.');
      return;
    }
    if (next.size > MAX_FILE_SIZE) {
      setFile(null);
      setError('This file is larger than the 20 MB limit.');
      return;
    }
    if (next.size === 0) {
      setFile(null);
      setError('This file is empty.');
      return;
    }
    setFile(next);
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    chooseFile(event.target.files?.[0]);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    chooseFile(event.dataTransfer.files?.[0]);
  }

  async function parseResume() {
    if (!file || busy) return;
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const body = new FormData();
      body.append('file', file);
      const response = await fetch('/api/resume/parse', { method: 'POST', body });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? 'Resume parsing failed.');
      setResult(payload as ParseResult);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong while parsing this file.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f8fa] text-slate-900">
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-10">
          <a href="/" className="flex items-center gap-3" aria-label="Roviq home">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-950 text-sm font-bold text-white">R</span>
            <span className="text-xl font-semibold tracking-tight">roviq<span className="text-indigo-600">.</span></span>
          </a>
          <span className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500">Resume workspace · Preview</span>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-10 lg:py-16">
        <section>
          <div className="mb-8 max-w-2xl">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-indigo-600">Start with your resume</p>
            <h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">Make your experience<br className="hidden sm:block" /> work harder.</h1>
            <p className="mt-5 text-base leading-7 text-slate-600">Upload an existing resume. Roviq will extract its content and organise what it can identify into a reviewable draft.</p>
          </div>

          <div
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={`rounded-3xl border-2 border-dashed bg-white p-7 text-center transition sm:p-12 ${dragging ? 'border-indigo-500 bg-indigo-50/60' : 'border-slate-300'}`}
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
              <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7" aria-hidden="true"><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 15.5v3A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5v-3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
            <h2 className="mt-5 text-lg font-semibold text-slate-900">Drop your resume here</h2>
            <p className="mt-2 text-sm text-slate-500">or choose a file from your device</p>
            <input ref={inputRef} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={onFileChange} className="sr-only" aria-label="Choose resume file" />
            <button type="button" onClick={() => inputRef.current?.click()} className="mt-6 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50">Browse files</button>
            <p className="mt-5 text-xs text-slate-400">PDF or DOCX · Maximum 20 MB · Scanned PDFs are not supported yet</p>
          </div>

          {file && (
            <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xs font-bold uppercase text-slate-600">{file.name.split('.').pop()}</div>
                <div className="min-w-0"><p className="truncate text-sm font-semibold">{file.name}</p><p className="mt-1 text-xs text-slate-500">{formatBytes(file.size)}</p></div>
              </div>
              <div className="flex shrink-0 gap-2">
                <button type="button" onClick={() => { setFile(null); setResult(null); if (inputRef.current) inputRef.current.value = ''; }} className="rounded-xl px-3 py-2 text-sm text-slate-500 hover:bg-slate-100">Remove</button>
                <button type="button" disabled={busy} onClick={parseResume} className="rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-wait disabled:opacity-60">{busy ? 'Extracting…' : 'Extract resume'}</button>
              </div>
            </div>
          )}

          {busy && <div className="mt-5 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 text-sm text-indigo-800"><span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-indigo-600" />Reading document structure and extracting text. Larger files may take a moment.</div>}
          {error && <div role="alert" className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}

          {result && (
            <section className="mt-10 space-y-5" aria-live="polite">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">Extraction complete</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">Your resume draft</h2></div>
                <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">{result.file.format.toUpperCase()} · {result.file.pageCount} {result.file.pageCount === 1 ? 'page' : 'pages'}</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Contact</p>
                  <p className="mt-3 text-lg font-semibold">{result.resume.basics.name || 'Name not detected'}</p>
                  <p className="mt-1 text-sm text-slate-600">{result.resume.basics.email || 'Email not detected'}{result.resume.basics.phone ? ` · ${result.resume.basics.phone}` : ''}</p>
                  <p className="mt-2 text-xs text-slate-400">Confidence: name {result.confidence.name}, email {result.confidence.email}, phone {result.confidence.phone}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Professional summary</p>
                  <p className="mt-3 text-sm leading-6 text-slate-700">{result.resume.summary || 'No summary section detected.'}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Skills detected</p>
                  {result.resume.skills.length ? <div className="mt-3 flex flex-wrap gap-2">{result.resume.skills.map((skill) => <span key={skill} className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm text-slate-700">{skill}</span>)}</div> : <p className="mt-3 text-sm text-slate-500">No clearly labelled skills section detected.</p>}
                </div>
              </div>
              {result.warnings.length > 0 && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5"><p className="text-sm font-semibold text-amber-900">Review needed</p><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-800">{result.warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul></div>}
              {result.unassignedBlocks.length > 0 && <details className="rounded-2xl border border-slate-200 bg-white p-5"><summary className="cursor-pointer text-sm font-semibold">Unclassified content ({result.unassignedBlocks.length} blocks)</summary><div className="mt-4 space-y-3">{result.unassignedBlocks.map((block) => <p key={block.blockId} className="border-l-2 border-slate-200 pl-3 text-sm leading-6 text-slate-600">{block.text}</p>)}</div></details>}
              <details className="rounded-2xl border border-slate-200 bg-white p-5"><summary className="cursor-pointer text-sm font-semibold">View extracted source text</summary><pre className="mt-4 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-600">{result.extractedText}</pre></details>
              <p className="text-xs leading-5 text-slate-400">This is a first-pass extraction preview, not a saved resume. Check all fields before using this content.</p>
            </section>
          )}
        </section>

        <aside className="space-y-4 lg:pt-4">
          <div className="rounded-3xl bg-slate-950 p-6 text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-300">How it works</p>
            <ol className="mt-6 space-y-6">
              <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold">01</span><div><p className="text-sm font-semibold">Upload</p><p className="mt-1 text-xs leading-5 text-slate-400">Choose a PDF or Word document.</p></div></li>
              <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold">02</span><div><p className="text-sm font-semibold">Extract</p><p className="mt-1 text-xs leading-5 text-slate-400">Read text and document structure.</p></div></li>
              <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold">03</span><div><p className="text-sm font-semibold">Review</p><p className="mt-1 text-xs leading-5 text-slate-400">Check detected fields and unresolved content.</p></div></li>
            </ol>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <p className="text-sm font-semibold">Built on evidence</p>
            <p className="mt-2 text-sm leading-6 text-slate-500">Roviq does not invent missing employers, dates, qualifications, or achievements. Uncertain content stays visible for your review.</p>
          </div>
          <p className="px-2 text-xs leading-5 text-slate-400">Preview build · Files are processed for this request only and are not stored.</p>
        </aside>
      </div>
    </main>
  );
}
