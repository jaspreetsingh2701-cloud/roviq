'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import { resumeSchema, type Resume } from '@roviq/resume-schema';
import type { AtsXrayReport } from '@roviq/document-parser';
import { ResumeExportPanel } from '@/components/ResumeExportPanel';
import { GuestPreviewBanner } from '@/components/GuestPreviewBanner';
import { readGuestResumes, writeGuestResumes } from '@/lib/guest-resume-storage';
import {
  matchResumeToJobDescription,
  previewAtsPointsImpact,
  type AtsPointsImpact,
  type JobMatchReport,
} from '@roviq/ats-engine';
import {
  apiRequest,
  clearSession,
  deleteStoredResumeFile,
  readSession,
  refreshSession,
  saveSession,
  signIn,
  signOut,
  signUp,
  uploadResumeFile,
  type AuthSession,
} from '@/lib/roviq-client';

interface ParseResult {
  file: { name: string; format: 'pdf' | 'docx'; pageCount: number };
  extractedText: string;
  resume: Resume;
  confidence: Record<string, 'high' | 'medium' | 'low' | 'not-found'>;
  unassignedBlocks: { blockId: string; text: string; reason: string }[];
  warnings: string[];
  atsXray: AtsXrayReport;
}

interface SavedResume {
  id: string;
  title: string;
  status: string;
  schemaVersion: number;
  updatedAt: string;
  parentResumeId?: string | null;
  content?: {
    resume?: unknown;
    sourceFile?: StoredFile;
    confidence?: ParseResult['confidence'];
    warnings?: string[];
    atsXray?: AtsXrayReport;
    unassignedBlocks?: ParseResult['unassignedBlocks'];
  } | null;
}

interface ResumeVersionItem {
  id: string;
  version: number;
  title: string;
  schemaVersion: number;
  createdAt: string;
}

interface StoredFile {
  bucket: string;
  path: string;
  name: string;
  mimeType: string;
  size: number;
}

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const SECTION_KEYS = ['experience', 'education', 'certifications', 'projects', 'customSections'] as const;
type SectionKey = (typeof SECTION_KEYS)[number];
type SectionDrafts = Record<SectionKey, string>;

const EMPTY_DRAFTS: SectionDrafts = {
  experience: '[]',
  education: '[]',
  certifications: '[]',
  projects: '[]',
  customSections: '[]',
};

function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function sectionDraftsFromResume(resume: Resume): SectionDrafts {
  return {
    experience: JSON.stringify(resume.experience, null, 2),
    education: JSON.stringify(resume.education, null, 2),
    certifications: JSON.stringify(resume.certifications, null, 2),
    projects: JSON.stringify(resume.projects, null, 2),
    customSections: JSON.stringify(resume.customSections, null, 2),
  };
}

export default function HomePage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [guestMode, setGuestMode] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMessage, setAuthMessage] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState('');
  const [resume, setResume] = useState<Resume | null>(null);
  const [baselineResume, setBaselineResume] = useState<Resume | null>(null);
  const [pointsImpact, setPointsImpact] = useState<AtsPointsImpact | null>(null);
  const [sectionDrafts, setSectionDrafts] = useState<SectionDrafts>(EMPTY_DRAFTS);
  const [sourceFile, setSourceFile] = useState<StoredFile | null>(null);
  const [confidence, setConfidence] = useState<ParseResult['confidence']>({});
  const [warnings, setWarnings] = useState<string[]>([]);
  const [atsXray, setAtsXray] = useState<AtsXrayReport | null>(null);
  const [jobDescription, setJobDescription] = useState('');
  const [jobMatch, setJobMatch] = useState<JobMatchReport | null>(null);
  const [unassignedBlocks, setUnassignedBlocks] = useState<ParseResult['unassignedBlocks']>([]);
  const [savedResumes, setSavedResumes] = useState<SavedResume[]>([]);
  const [resumeVersions, setResumeVersions] = useState<ResumeVersionItem[]>([]);
  const [activeResumeId, setActiveResumeId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState('');
  const [currentStep, setCurrentStep] = useState(0);
  const [parsing, setParsing] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function restoreSession() {
      try {
        const stored = readSession();
        if (!stored) return;
        const valid = stored.expires_at < Math.floor(Date.now() / 1000) + 60
          ? await refreshSession(stored)
          : stored;
        if (mounted) setSession(valid);
      } catch {
        clearSession();
        if (mounted) setSession(null);
      } finally {
        if (mounted) setAuthLoading(false);
      }
    }
    void restoreSession();
    return () => { mounted = false; };
  }, []);

  const loadSavedResumes = useCallback(async (current: AuthSession) => {
    const items = await apiRequest<SavedResume[]>('/resumes', current);
    setSavedResumes(items);
  }, []);

  useEffect(() => {
    if (!guestMode || typeof window === 'undefined') return;
    const localResumes = readGuestResumes<SavedResume>();
    setSavedResumes(localResumes);
    try {
      const raw = window.localStorage.getItem('roviq.workspace.progress');
      if (raw) {
        const draft = JSON.parse(raw) as { resume?: unknown; sectionDrafts?: SectionDrafts; fileName?: string; step?: number };
        const parsed = resumeSchema.safeParse(draft.resume);
        if (parsed.success && !resume) {
          setResume(parsed.data);
          setBaselineResume(parsed.data);
          setSectionDrafts(draft.sectionDrafts ?? sectionDraftsFromResume(parsed.data));
          setFileName(draft.fileName ?? '');
          setCurrentStep(Math.min(Math.max(draft.step ?? 1, 1), 3));
          setNotice('Your previous browser draft has been restored.');
        }
      }
    } catch {
      // Ignore an invalid progress snapshot; saved local resumes remain available.
    }
  }, [guestMode, resume]);

  const loadResumeVersions = useCallback(async (current: AuthSession, resumeId: string) => {
    const items = await apiRequest<ResumeVersionItem[]>(`/resumes/${resumeId}/versions`, current);
    setResumeVersions(items);
  }, []);

  useEffect(() => {
    if (!session) return;
    void loadSavedResumes(session).catch((cause: unknown) => {
      setError(cause instanceof Error ? cause.message : 'Could not load saved resumes.');
    });
  }, [session, loadSavedResumes]);

  const hasDraft = Boolean(resume);

  useEffect(() => {
    if (!guestMode || !resume || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem('roviq.workspace.progress', JSON.stringify({
        resume,
        sectionDrafts,
        fileName,
        step: currentStep,
        updatedAt: new Date().toISOString(),
      }));
    } catch {
      setNotice('Browser storage is full. Save a local copy before leaving this page.');
    }
  }, [guestMode, resume, sectionDrafts, fileName, currentStep]);
  const activeTitle = useMemo(() => savedResumes.find((item) => item.id === activeResumeId)?.title ?? '', [savedResumes, activeResumeId]);

  function chooseFile(next: File | undefined) {
    setError('');
    setNotice('');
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
    setFileName(next.name);
    setResume(null);
    setActiveResumeId(null);
    setSourceFile(null);
    setWarnings([]);
    setAtsXray(null);
    setJobMatch(null); setPointsImpact(null);
    setUnassignedBlocks([]);
    void parseResume(next);
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    chooseFile(event.target.files?.[0]);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    chooseFile(event.dataTransfer.files?.[0]);
  }

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setAuthMessage('');
    try {
      const next = authMode === 'signin'
        ? await signIn(email.trim(), password)
        : await signUp(email.trim(), password);
      setPassword('');
      if (!next) {
        setAuthMessage('Account created. Check your email to confirm your address, then sign in.');
        return;
      }
      saveSession(next);
      setSession(next);
      setAuthMessage(authMode === 'signup' ? 'Account created and signed in.' : 'Signed in successfully.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    if (!session) return;
    setBusy(true);
    try {
      await signOut(session);
    } finally {
      clearSession();
      setSession(null);
      setSavedResumes([]);
      setResumeVersions([]);
      setResume(null);
      setActiveResumeId(null);
      setBusy(false);
    }
  }

  async function parseResume(selectedFile: File) {
    if (busy) return;
    setBusy(true);
    setParsing(true);
    setCurrentStep(0);
    setError('');
    setNotice('');
    try {
      const body = new FormData();
      body.append('file', selectedFile);
      const response = await fetch('/api/resume/parse', { method: 'POST', body });
      const payload = (await response.json()) as ParseResult & { error?: string };
      if (!response.ok) throw new Error(payload.error ?? 'Resume parsing failed.');
      const validated = resumeSchema.parse(payload.resume);
      setResume(validated);
      setBaselineResume(validated);
      setPointsImpact(null);
      setSectionDrafts(sectionDraftsFromResume(validated));
      setConfidence(payload.confidence);
      setWarnings(payload.warnings);
      setAtsXray(payload.atsXray);
      setJobMatch(null); setPointsImpact(null);
      setUnassignedBlocks(payload.unassignedBlocks);
      setSourceFile(null);
      setActiveResumeId(null);
      setCurrentStep(1);
      setNotice('Extraction complete. Review the extracted content before continuing.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong while parsing this file.');
    } finally {
      setParsing(false);
      setBusy(false);
    }
  }

  function updateBasics(field: 'name' | 'email' | 'phone' | 'location', value: string) {
    setJobMatch(null); setPointsImpact(null);
    setResume((current) => current ? {
      ...current,
      basics: { ...current.basics, [field]: value },
    } : current);
  }

  function updateLinks(value: string) {
    setJobMatch(null); setPointsImpact(null);
    setResume((current) => current ? {
      ...current,
      basics: {
        ...current.basics,
        links: value.split('\n').map((item) => item.trim()).filter(Boolean),
      },
    } : current);
  }

  function updateSectionItem(key: SectionKey, index: number, field: string, value: string) {
    setJobMatch(null); setPointsImpact(null);
    setSectionDrafts((current) => {
      const items = JSON.parse(current[key]) as Record<string, unknown>[];
      const item = { ...items[index] };
      const previous = item[field];
      let next: unknown = value;
      if (typeof previous === 'number') next = value.trim() === '' ? '' : Number(value);
      else if (typeof previous === 'boolean') next = value === 'true';
      else if (previous !== null && typeof previous === 'object') {
        try { next = JSON.parse(value) as unknown; } catch { return current; }
      }
      item[field] = next;
      items[index] = item;
      return { ...current, [key]: JSON.stringify(items, null, 2) };
    });
  }

  function addSectionItem(key: SectionKey) {
    const templates: Record<SectionKey, Record<string, unknown>> = {
      experience: { role: '', company: '', location: '', startDate: '', endDate: '', description: '' },
      education: { degree: '', institution: '', location: '', startDate: '', endDate: '' },
      certifications: { name: '', issuer: '', date: '' },
      projects: { name: '', description: '', technologies: '' },
      customSections: { title: '', content: '' },
    };
    setSectionDrafts((current) => ({
      ...current,
      [key]: JSON.stringify([...JSON.parse(current[key]), templates[key]], null, 2),
    }));
    setJobMatch(null); setPointsImpact(null);
  }

  function removeSectionItem(key: SectionKey, index: number) {
    setSectionDrafts((current) => ({
      ...current,
      [key]: JSON.stringify((JSON.parse(current[key]) as unknown[]).filter((_, itemIndex) => itemIndex !== index), null, 2),
    }));
    setJobMatch(null); setPointsImpact(null);
  }

  function updateSectionDraft(key: SectionKey, value: string) {
    setJobMatch(null); setPointsImpact(null);
    setSectionDrafts((current) => ({ ...current, [key]: value }));
  }

  function getEditedResume(): Resume {
    if (!resume) throw new Error('Upload or open a resume before saving.');
    const parsedSections = Object.fromEntries(
      SECTION_KEYS.map((key) => {
        const parsed: unknown = JSON.parse(sectionDrafts[key]);
        if (!Array.isArray(parsed) || parsed.some((item) => !item || typeof item !== 'object' || Array.isArray(item))) {
          throw new Error(`${key} must be a JSON array of objects.`);
        }
        return [key, parsed];
      }),
    );
    return resumeSchema.parse({
      ...resume,
      skills: resume.skills,
      ...parsedSections,
    });
  }

  async function saveResume() {
    if ((!session && !guestMode) || !resume || busy) return;
    const currentSession = session;
    setBusy(true);
    setError('');
    setNotice('');
    let createdId: string | null = null;
    let uploadedPath: string | null = null;
    try {
      const edited = getEditedResume();
      const title = activeResumeId
        ? activeTitle || fileName || 'Untitled resume'
        : edited.basics.name.trim()
          ? `${edited.basics.name.trim()} — Resume`
          : fileName || 'Untitled resume';
      const content = {
        resume: edited,
        ...(sourceFile && !guestMode ? { sourceFile } : {}),
        confidence,
        warnings,
        ...(atsXray ? { atsXray } : {}),
        unassignedBlocks,
      };

      if (guestMode) {
        const resumeId = activeResumeId ?? crypto.randomUUID();
        const existing = savedResumes.find((item) => item.id === resumeId);
        const saved: SavedResume = {
          id: resumeId,
          title,
          status: 'draft',
          schemaVersion: 1,
          updatedAt: new Date().toISOString(),
          parentResumeId: null,
          content,
        };
        const next = existing
          ? savedResumes.map((item) => item.id === resumeId ? saved : item)
          : [saved, ...savedResumes];
        writeGuestResumes(next);
        setSavedResumes(next);
        setActiveResumeId(resumeId);
        setResume(edited);
        setBaselineResume(edited);
        setPointsImpact(null);
        setFile(null);
        if (inputRef.current) inputRef.current.value = '';
        setNotice('Saved in this browser only. Sign in later to use cloud storage and sync across devices.');
        return;
      }

      if (!session) throw new Error('Sign in or continue as guest to save this resume.');
      if (!currentSession) throw new Error('Your session expired. Please sign in again.');
      let resumeId = activeResumeId;
      if (resumeId) {
        await apiRequest<SavedResume>(`/resumes/${resumeId}`, currentSession, {
          method: 'PATCH',
          body: JSON.stringify({ title, content }),
        });
      } else {
        const created = await apiRequest<SavedResume>('/resumes', currentSession, {
          method: 'POST',
          body: JSON.stringify({ title, content }),
        });
        resumeId = created.id;
        createdId = created.id;

        if (file) {
          const uploaded = await uploadResumeFile(file, currentSession, created.id);
          uploadedPath = uploaded.path;
          const updatedContent = { ...content, sourceFile: uploaded };
          await apiRequest<SavedResume>(`/resumes/${created.id}`, currentSession, {
            method: 'PATCH',
            body: JSON.stringify({ content: updatedContent }),
          });
          setSourceFile(uploaded);
        }
      }

      // The database and file are now persisted; do not roll them back if a later list refresh fails.
      createdId = null;
      uploadedPath = null;
      setActiveResumeId(resumeId);
      await loadResumeVersions(currentSession, resumeId).catch(() => {
        setError('Your resume was saved, but version history could not be refreshed. Reload the page to update it.');
      });
      setResume(edited);
      setBaselineResume(edited);
      setPointsImpact(null);
      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
      setNotice('Resume saved securely. You can reopen it from your saved resumes.');
      await loadSavedResumes(currentSession).catch(() => {
        setError('Your resume was saved, but the saved-resume list could not be refreshed. Reload the page to update it.');
      });
    } catch (cause) {
      if (createdId && currentSession) {
        if (uploadedPath) await deleteStoredResumeFile(uploadedPath, currentSession).catch(() => undefined);
        await apiRequest<void>(`/resumes/${createdId}`, currentSession, { method: 'DELETE' }).catch(() => undefined);
      }
      setError(cause instanceof Error ? cause.message : 'The resume could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  async function openSavedResume(id: string) {
    if ((!session && !guestMode) || busy) return;
    if (guestMode) {
      const saved = savedResumes.find((item) => item.id === id);
      const parsed = resumeSchema.safeParse(saved?.content?.resume);
      if (!saved || !parsed.success) {
        setError('This local draft is unavailable or has an unsupported format.');
        return;
      }
      setResume(parsed.data);
      setBaselineResume(parsed.data);
      setPointsImpact(null);
      setSectionDrafts(sectionDraftsFromResume(parsed.data));
      setSourceFile(null);
      setConfidence(saved.content?.confidence ?? {});
      setWarnings(saved.content?.warnings ?? []);
      setAtsXray(saved.content?.atsXray ?? null);
      setJobMatch(null);
      setUnassignedBlocks(saved.content?.unassignedBlocks ?? []);
      setActiveResumeId(saved.id);
      setResumeVersions([]);
      setFileName(saved.title);
      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
      setNotice('Local draft opened. Changes stay in this browser until you save again.');
      return;
    }
    if (!session) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const saved = await apiRequest<SavedResume>(`/resumes/${id}`, session);
      const parsed = resumeSchema.safeParse(saved.content?.resume);
      if (!parsed.success) throw new Error('This saved item does not contain a supported resume draft.');
      setResume(parsed.data);
      setBaselineResume(parsed.data);
      setPointsImpact(null);
      setSectionDrafts(sectionDraftsFromResume(parsed.data));
      setSourceFile(saved.content?.sourceFile ?? null);
      setConfidence(saved.content?.confidence ?? {});
      setWarnings(saved.content?.warnings ?? []);
      setAtsXray(saved.content?.atsXray ?? null);
      setJobMatch(null); setPointsImpact(null);
      setUnassignedBlocks(saved.content?.unassignedBlocks ?? []);
      setActiveResumeId(saved.id);
      await loadResumeVersions(session, saved.id).catch(() => {
        setError('Resume opened, but version history could not be loaded.');
      });
      setFileName(saved.title);
      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
      setNotice('Saved resume opened. Your changes will update this version.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not open this resume.');
    } finally {
      setBusy(false);
    }
  }

  async function createResumeVariant() {
    if (!session || !activeResumeId || busy) return;
    const active = savedResumes.find((item) => item.id === activeResumeId);
    if (active?.parentResumeId) return;
    const title = window.prompt('Name this job-specific variant (for example, Senior React Engineer — Acme):');
    if (!title?.trim()) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const created = await apiRequest<SavedResume>(`/resumes/${activeResumeId}/variants`, session, { method: 'POST', body: JSON.stringify({ title: title.trim() }) });
      await loadSavedResumes(session);
      const saved = await apiRequest<SavedResume>(`/resumes/${created.id}`, session);
      const parsed = resumeSchema.safeParse(saved.content?.resume);
      if (!parsed.success) throw new Error('The new variant does not contain a supported resume draft.');
      setResume(parsed.data); setBaselineResume(parsed.data); setSectionDrafts(sectionDraftsFromResume(parsed.data));
      setSourceFile(saved.content?.sourceFile ?? null); setConfidence(saved.content?.confidence ?? {}); setWarnings(saved.content?.warnings ?? []);
      setAtsXray(saved.content?.atsXray ?? null); setUnassignedBlocks(saved.content?.unassignedBlocks ?? []);
      setActiveResumeId(saved.id); await loadResumeVersions(session, saved.id);
      setNotice('Job-specific variant created. Changes to it will not modify the master resume.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not create this variant.'); }
    finally { setBusy(false); }
  }

  async function restoreResumeVersion(versionId: string) {
    if (!session || !activeResumeId || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const restored = await apiRequest<SavedResume>(
        `/resumes/${activeResumeId}/versions/${versionId}/restore`,
        session,
        { method: 'POST' },
      );
      const parsed = resumeSchema.safeParse(restored.content?.resume);
      if (!parsed.success) throw new Error('The selected version does not contain a supported resume draft.');
      setResume(parsed.data);
      setBaselineResume(parsed.data);
      setPointsImpact(null);
      setJobMatch(null);
      setSectionDrafts(sectionDraftsFromResume(parsed.data));
      setSourceFile(restored.content?.sourceFile ?? null);
      setConfidence(restored.content?.confidence ?? {});
      setWarnings(restored.content?.warnings ?? []);
      setAtsXray(restored.content?.atsXray ?? null);
      setUnassignedBlocks(restored.content?.unassignedBlocks ?? []);
      await loadResumeVersions(session, activeResumeId);
      setNotice('Earlier version restored as a new version. Your previous history is preserved.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not restore this version.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteResume(id: string) {
    if ((!session && !guestMode) || busy || !window.confirm('Delete this saved resume? This cannot be undone.')) return;
    if (guestMode) {
      const next = savedResumes.filter((item) => item.id !== id);
      writeGuestResumes(next);
      setSavedResumes(next);
      if (activeResumeId === id) {
        setResume(null);
        setActiveResumeId(null);
        setResumeVersions([]);
        setSourceFile(null);
      }
      setNotice('Local draft deleted from this browser.');
      return;
    }
    if (!session) return;
    setBusy(true);
    setError('');
    try {
      const item = await apiRequest<SavedResume>(`/resumes/${id}`, session);
      if (item.content?.sourceFile?.path) {
        await deleteStoredResumeFile(item.content.sourceFile.path, session);
      }
      await apiRequest<void>(`/resumes/${id}`, session, { method: 'DELETE' });
      if (activeResumeId === id) {
        setResumeVersions([]);
        setResume(null);
        setActiveResumeId(null);
        setSourceFile(null);
      }
      await loadSavedResumes(session);
      setNotice('Resume deleted.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not delete this resume.');
    } finally {
      setBusy(false);
    }
  }

  if (authLoading) {
    return <main className="flex min-h-screen items-center justify-center bg-[#F8F6ED] text-sm text-slate-500">Loading your workspace…</main>;
  }

  if (!session && !guestMode) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F8F6ED] px-5 py-12 text-slate-900">
        <section className="w-full max-w-md rounded-3xl border border-[#E6E2D5] bg-[#FFFDF7] p-8 shadow-sm">
          <a href="/" className="flex items-center gap-3" aria-label="Roviq home">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#103C27] text-sm font-bold text-white">R</span>
            <span className="text-xl font-semibold tracking-tight">roviq<span className="text-[#103C27]">.</span></span>
          </a>
          <p className="mt-9 text-xs font-semibold uppercase tracking-[0.2em] text-[#103C27]">Your resume workspace</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">{authMode === 'signin' ? 'Welcome back.' : 'Create your account.'}</h1>
          <p className="mt-3 text-sm leading-6 text-slate-500">Sign in to review, save and manage your resumes securely.</p>
          <form className="mt-8 space-y-4" onSubmit={handleAuth}>
            <label className="block text-sm font-medium">Email
              <input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-[#D6DCCF] px-4 py-3 text-sm outline-none transition focus:border-[#52765D] focus:ring-2 focus:ring-[#E1EBD9]" />
            </label>
            <label className="block text-sm font-medium">Password
              <input type="password" autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'} minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-[#D6DCCF] px-4 py-3 text-sm outline-none transition focus:border-[#52765D] focus:ring-2 focus:ring-[#E1EBD9]" />
            </label>
            {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
            {authMessage && <p role="status" className="rounded-xl bg-[#E1EBD9] p-3 text-sm text-[#103C27]">{authMessage}</p>}
            <button disabled={busy} className="w-full rounded-xl bg-[#103C27] px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60">{busy ? 'Please wait…' : authMode === 'signin' ? 'Sign in' : 'Create account'}</button>
          </form>
          <button type="button" onClick={() => { setAuthMode(authMode === 'signin' ? 'signup' : 'signin'); setError(''); setAuthMessage(''); }} className="mt-6 w-full text-sm text-slate-500 hover:text-slate-900">
            {authMode === 'signin' ? 'New to Roviq? Create an account' : 'Already have an account? Sign in'}
          </button>
          <div className="my-6 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400"><span className="h-px flex-1 bg-slate-200" />or<span className="h-px flex-1 bg-slate-200" /></div>
          <button type="button" onClick={() => { setGuestMode(true); setError(''); setAuthMessage(''); }} className="w-full rounded-xl border border-emerald-900/20 bg-[#f2f5e9] px-5 py-3 text-sm font-semibold text-[#123d29] transition hover:bg-[#e8eedb]">
            Continue as guest <span aria-hidden="true">→</span>
          </button>
          <p className="mt-3 text-center text-xs leading-5 text-slate-500">Explore the workspace without connecting Supabase. Your demo drafts stay in this browser.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="workspace-shell min-h-screen bg-[#F8F6ED] text-slate-900">
      <div className="roviq-app-shell">
        <aside className="roviq-sidebar">
          <a href="/" className="roviq-brand" aria-label="Roviq home"><span className="roviq-brand-mark">r.</span><span>roviq</span></a>
          <div className="roviq-sidebar-label">WORKSPACE</div>
          <nav className="roviq-nav" aria-label="Workspace navigation">
            <button type="button" className={`roviq-nav-item ${currentStep === 0 ? 'is-active' : ''}`} onClick={() => setCurrentStep(0)}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>Dashboard</button>
            <button type="button" className={`roviq-nav-item ${currentStep === 0 && hasDraft ? 'is-active' : ''}`} onClick={() => setCurrentStep(0)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h7l4 4V20a1 1 0 0 1-1 1H7a2 2 0 0 1-2-2V5.5a2 2 0 0 1 2-2Z"/><path d="M14 3.5V8h4M8 12h8M8 16h8"/></svg>Resume Builder</button>
            <button type="button" className={`roviq-nav-item ${currentStep === 1 ? 'is-active' : ''}`} onClick={() => hasDraft && setCurrentStep(1)} disabled={!hasDraft}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V5m0 14h16M7 15l4-4 3 2 5-6"/><path d="M16 7h3v3"/></svg>ATS Check</button>
            <button type="button" className={`roviq-nav-item ${currentStep === 2 ? 'is-active' : ''}`} onClick={() => hasDraft && setCurrentStep(2)} disabled={!hasDraft}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 4 6 6M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z"/></svg>Tailor Resume</button>
            <button type="button" className={`roviq-nav-item ${currentStep === 3 ? 'is-active' : ''}`} onClick={() => hasDraft && setCurrentStep(3)} disabled={!hasDraft}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h8M8 15h5"/></svg>Templates</button>
            <button type="button" className="roviq-nav-item" onClick={() => setNotice('Cover letter workspace will be available here soon.')}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>Cover Letter</button>
          </nav>
          <div className="roviq-sidebar-bottom"><div className="roviq-sidebar-note"><span className="roviq-note-dot"/>Your work is saved privately</div>
            {guestMode ? <span className="roviq-account-pill">Guest workspace · Local only</span> : <div className="roviq-account-row"><span className="roviq-avatar">{(session?.user.email?.[0] ?? 'R').toUpperCase()}</span><span className="roviq-account-email">{session?.user.email}</span><button type="button" onClick={handleSignOut} disabled={busy} aria-label="Sign out">↗</button></div>}
          </div>
        </aside>
        <div className="roviq-main-column">
          <header className="roviq-topbar"><div><span className="roviq-breadcrumb">Workspace</span><span className="roviq-breadcrumb-separator">/</span><strong>{['Resume builder','Review & edit','Tailor resume','Preview & export'][currentStep]}</strong></div><div className="roviq-topbar-right"><span className="roviq-status-pill">{guestMode ? 'Guest preview' : 'Private workspace'}</span><span className="roviq-save-state">{busy ? 'Working…' : 'Draft autosave enabled'}</span></div></header>
          <div className="roviq-content-area">
      <div className="resume-workspace-grid grid min-w-0 gap-8 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section className="min-w-0">
          <div className="workspace-page-heading mb-7">
            <p className="workspace-eyebrow">RESUME WORKSPACE</p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">{['Build your resume','Review your details','Improve your ATS match','Choose a template'][currentStep]}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{['Start with your existing resume. We’ll organise the content so you can review it.','Check extracted details and make corrections before saving.','See how edits may affect your resume’s ATS readiness.','Choose a clean, readable layout and export your resume.'][currentStep]}</p>
            <div className="workspace-progress" aria-label={`Step ${currentStep + 1} of 4`}>
              {['Upload','Review','Improve','Export'].map((label,index)=><div key={label} className={`workspace-progress-step ${index <= currentStep ? 'is-complete' : ''} ${index === currentStep ? 'is-current' : ''}`}><span>{index < currentStep ? '✓' : index + 1}</span><small>{label}</small></div>)}
            </div>
            {guestMode && <GuestPreviewBanner onExit={() => { setGuestMode(false); setSavedResumes([]); setError(''); setNotice(''); }} />}
          </div>

          {currentStep === 0 && <div
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={`rounded-3xl border-2 border-dashed bg-[#FFFDF7] p-7 text-center transition sm:p-10 ${dragging ? 'border-[#52765D] bg-[#F1F4EA]/60' : 'border-[#D6DCCF]'}`}
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1F4EA] text-[#0B2F1E]">
              <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7" aria-hidden="true"><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 15.5v3A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5v-3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
            <h2 className="mt-5 text-lg font-semibold">Drop your resume here</h2>
            <p className="mt-2 text-sm text-slate-500">PDF or DOCX · Maximum 20 MB</p>
            <input ref={inputRef} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={onFileChange} className="sr-only" aria-label="Choose resume file" />
            <button type="button" onClick={() => inputRef.current?.click()} className="mt-5 rounded-xl border border-[#D6DCCF] bg-[#FFFDF7] px-5 py-2.5 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50">Browse files</button>
          </div>}

          {file && currentStep === 0 && <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-[#E6E2D5] bg-[#FFFDF7] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0"><p className="truncate text-sm font-semibold">{file.name}</p><p className="mt-1 text-xs text-slate-500">{formatBytes(file.size)}</p></div>
            <p role="status" className="shrink-0 text-sm font-medium text-slate-600">{busy ? 'Extracting resume…' : resume ? 'Extraction complete' : 'Ready to review'}</p>
          </div>}

          {error && <p role="alert" className="mt-5 rounded-2xl border border-rose-200 bg-[#F8E8E3] p-4 text-sm text-[#8B3F31]">{error}</p>}
          {notice && <p role="status" className="mt-5 rounded-2xl border border-[#CBDCBE] bg-[#E1EBD9] p-4 text-sm text-[#103C27]">{notice}</p>}

          {parsing && <section role="status" aria-live="polite" className="mt-5 rounded-2xl border border-[#D6DCCF] bg-[#E1EBD9] p-5">
            <div className="flex items-center gap-3">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#AAB99F] border-t-[#103C27]" />
              <div><p className="text-sm font-semibold text-[#103C27]">Reading your resume…</p><p className="mt-1 text-xs text-[#52765D]">Extracting text and identifying sections. This may take a few seconds.</p></div>
            </div>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#C9D7BE]"><div className="h-full w-2/3 animate-pulse rounded-full bg-[#103C27]" /></div>
          </section>}

          {currentStep === 1 && atsXray && <section className="mt-8 rounded-3xl border border-[#E6E2D5] bg-[#FFFDF7] p-6" aria-label="ATS X-Ray diagnostics">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#103C27]">Parser diagnostics · v{atsXray.version}</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">ATS X-Ray</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">A transparent view of what the parser could verify in your {atsXray.format.toUpperCase()} file. Warnings are review prompts, not an ATS pass/fail verdict.</p></div>
              <div className="flex gap-3 text-center text-xs">
                <div className="rounded-xl bg-[#E1EBD9] px-3 py-2"><strong className="block text-lg text-[#103C27]">{atsXray.summary.passed}</strong><span className="text-[#103C27]">Passed</span></div>
                <div className="rounded-xl bg-amber-50 px-3 py-2"><strong className="block text-lg text-amber-700">{atsXray.summary.warnings}</strong><span className="text-amber-700">Review</span></div>
                <div className="rounded-xl bg-slate-100 px-3 py-2"><strong className="block text-lg text-slate-600">{atsXray.summary.unknown}</strong><span className="text-slate-600">Unknown</span></div>
              </div>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {atsXray.diagnostics.map((item) => <article key={item.id} className="rounded-2xl border border-[#E6E2D5] p-4">
                <div className="flex items-center justify-between gap-3"><h3 className="text-sm font-semibold">{item.title}</h3><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${item.status === 'warning' ? 'bg-[#EEF2D4] text-[#526B2C]' : item.status === 'pass' ? 'bg-[#E1EBD9] text-[#103C27]' : 'bg-[#F0EFE8] text-[#718075]'}`}>{item.status.replace('-', ' ')}</span></div>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.summary}</p>
                {item.evidence.length > 0 && <ul className="mt-2 space-y-1 text-xs leading-5 text-slate-500">{item.evidence.map((evidence, index) => <li key={index}>• {evidence}</li>)}</ul>}
                <p className="mt-3 text-xs leading-5 text-slate-500">{item.recommendation}</p>
              </article>)}
            </div>
            <details className="mt-4 rounded-xl bg-slate-50 p-4"><summary className="cursor-pointer text-sm font-semibold">What this report cannot verify</summary><ul className="mt-3 list-disc space-y-1 pl-5 text-xs leading-5 text-slate-500">{atsXray.limitations.map((limitation) => <li key={limitation}>{limitation}</li>)}</ul></details>
          </section>}


          {currentStep === 2 && hasDraft && resume && baselineResume && <section className="mt-8 rounded-3xl border border-[#E1EBD9] bg-[#FFFDF7] p-6" aria-label="ATS points impact preview">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#103C27]">Edit simulation · M2.4</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">Points Impact</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Compare your current draft with the version you opened or extracted. This preview does not save or automatically change your resume.</p>
            </div>
            <button type="button" onClick={() => {
              try {
                setPointsImpact(previewAtsPointsImpact(baselineResume, getEditedResume()));
                setError('');
              } catch (cause) {
                setError(cause instanceof Error ? cause.message : 'Could not preview this edit.');
              }
            }} className="mt-5 rounded-xl bg-[#103C27] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B2F1E]">Preview points impact</button>
            {pointsImpact && <div className="mt-6 border-t border-slate-100 pt-5">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Starting score</p><p className="mt-1 text-3xl font-semibold">{pointsImpact.beforeScore}<span className="text-base text-slate-400">/100</span></p></div>
                <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Draft score</p><p className="mt-1 text-3xl font-semibold">{pointsImpact.afterScore}<span className="text-base text-slate-400">/100</span></p></div>
                <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Score change</p><p className={"mt-1 text-3xl font-semibold " + (pointsImpact.delta > 0 ? 'text-[#103C27]' : pointsImpact.delta < 0 ? 'text-rose-700' : 'text-slate-700')}>{pointsImpact.delta > 0 ? '+' : ''}{pointsImpact.delta}</p></div>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div><h3 className="text-sm font-semibold text-emerald-800">Improved checks ({pointsImpact.improved.length})</h3>{pointsImpact.improved.length ? <ul className="mt-2 space-y-2 text-sm text-slate-600">{pointsImpact.improved.map((item) => <li key={item.code}>+ {item.title} <span className="text-xs text-slate-400">({item.pointsImpact} pts recovered)</span></li>)}</ul> : <p className="mt-2 text-sm text-slate-500">No checks improved.</p>}</div>
                <div><h3 className="text-sm font-semibold text-rose-800">Regressed checks ({pointsImpact.regressed.length})</h3>{pointsImpact.regressed.length ? <ul className="mt-2 space-y-2 text-sm text-slate-600">{pointsImpact.regressed.map((item) => <li key={item.code}>− {item.title} <span className="text-xs text-slate-400">({item.pointsImpact} pts at risk)</span></li>)}</ul> : <p className="mt-2 text-sm text-slate-500">No checks regressed.</p>}</div>
              </div>
              <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">This is a deterministic comparison against Roviq’s current content-readiness rubric, not a hiring prediction. Keep only edits that are accurate and supported by your experience. Save separately when you are satisfied.</p>
            </div>}
          </section>}

          {currentStep === 2 && hasDraft && resume && <section className="mt-8 rounded-3xl border border-[#E6E2D5] bg-[#FFFDF7] p-6" aria-label="Job description matching">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#103C27]">Role relevance · M2.3</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">Match against a job description</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Paste the job description to compare its recognized requirements with your resume. Direct skills and evidence found in other sections are shown separately.</p>
            </div>
            <label className="mt-5 block text-sm font-semibold" htmlFor="job-description">Job description
              <textarea id="job-description" rows={8} value={jobDescription} onChange={(event) => { setJobDescription(event.target.value); setJobMatch(null); setPointsImpact(null); }} placeholder="Paste the full job description here…" className="mt-2 w-full rounded-2xl border border-[#D6DCCF] px-4 py-3 text-sm leading-6 outline-none focus:border-[#52765D] focus:ring-2 focus:ring-[#E1EBD9]" />
            </label>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">At least 80 characters. Matching runs locally with a curated skills catalog.</p>
              <button type="button" onClick={() => {
                try {
                  const edited = getEditedResume();
                  setJobMatch(matchResumeToJobDescription(edited, jobDescription));
                  setError('');
                } catch (cause) {
                  setError(cause instanceof Error ? cause.message : 'Could not compare this job description.');
                }
              }} disabled={jobDescription.trim().length < 80} className="rounded-xl bg-[#103C27] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B2F1E] disabled:cursor-not-allowed disabled:opacity-50">Run JD match</button>
            </div>
            {jobMatch && <div className="mt-6 border-t border-slate-100 pt-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">JD coverage score</p><p className="mt-1 text-4xl font-semibold tracking-tight text-slate-950">{jobMatch.score}<span className="text-lg text-slate-400">/100</span></p><p className="mt-1 text-sm capitalize text-slate-500">{jobMatch.band} coverage · catalog v{jobMatch.version}</p></div>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl bg-[#E1EBD9] px-3 py-2"><strong className="block text-lg text-[#103C27]">{jobMatch.counts.matched}</strong><span className="text-[#103C27]">Matched</span></div>
                  <div className="rounded-xl bg-amber-50 px-3 py-2"><strong className="block text-lg text-amber-700">{jobMatch.counts.partial}</strong><span className="text-amber-700">Partial</span></div>
                  <div className="rounded-xl bg-rose-50 px-3 py-2"><strong className="block text-lg text-rose-700">{jobMatch.counts.missing}</strong><span className="text-rose-700">Missing</span></div>
                </div>
              </div>
              {jobMatch.requirements.length === 0 ? <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">No terms from the current curated catalog were found in this description. This is not a 0% candidate-fit result; the catalog may not cover this role.</p> : <div className="mt-5 space-y-3">
                {jobMatch.requirements.map((item) => <article key={item.term} className="rounded-2xl border border-[#E6E2D5] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-sm font-semibold">{item.term}</h3><p className="mt-1 text-xs text-slate-500">{item.category} · {item.priority}</p></div><span className={"rounded-full px-3 py-1 text-xs font-semibold capitalize " + (item.status === 'matched' ? 'bg-[#E1EBD9] text-[#103C27]' : item.status === 'partial' ? 'bg-[#EEF2D4] text-[#526B2C]' : 'bg-rose-100 text-rose-800')}>{item.status}</span></div>
                  {item.evidence.length > 0 && <p className="mt-2 text-xs text-slate-500">Resume evidence: {item.evidence.join(', ')}</p>}
                </article>)}
              </div>}
              <details className="mt-4 rounded-xl bg-slate-50 p-4"><summary className="cursor-pointer text-sm font-semibold">How to interpret this report</summary><ul className="mt-3 list-disc space-y-1 pl-5 text-xs leading-5 text-slate-500">{jobMatch.limitations.map((limitation) => <li key={limitation}>{limitation}</li>)}</ul></details>
              <p className="mt-3 text-xs text-slate-400">Run the comparison again after editing your resume to refresh its evidence.</p>
            </div>}
          </section>}

          {(currentStep === 1 || currentStep === 3) && hasDraft && resume && <section className="mt-10 space-y-5" aria-label="Resume editor">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#103C27]">Review your content</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">{activeResumeId ? 'Edit saved resume' : 'Your resume draft'}</h2><p className="mt-1 text-xs text-slate-500">{guestMode ? 'Local browser draft · not synced to an account' : activeResumeId && savedResumes.find((item) => item.id === activeResumeId)?.parentResumeId ? 'Job-specific variant · edits are isolated from the master' : activeResumeId ? 'Master resume · canonical source for job-specific variants' : 'Unsaved draft'}</p></div>
              {currentStep === 3 && <button type="button" onClick={saveResume} disabled={busy} className="rounded-full bg-[#103C27] px-5 py-3 text-sm font-semibold text-[#FFFDF7] shadow-sm hover:bg-[#0B2F1E] disabled:opacity-60">{busy ? 'Saving…' : guestMode ? activeResumeId ? 'Save local changes' : 'Save locally' : activeResumeId ? 'Save changes' : 'Confirm & save resume'}</button>}
            </div>

            {currentStep === 1 && <>
            {activeResumeId && !guestMode && !savedResumes.find((item) => item.id === activeResumeId)?.parentResumeId && <div className="rounded-2xl border border-[#E1EBD9] bg-[#F1F4EA]/60 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold text-slate-900">Master resume</p><p className="mt-1 text-xs text-slate-600">Create a separate copy for a role or employer. The master remains unchanged.</p></div><button type="button" disabled={busy} onClick={createResumeVariant} className="rounded-xl bg-[#103C27] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B2F1E] disabled:opacity-60">Create job-specific variant</button></div></div>}
            <div className="rounded-2xl border border-[#E6E2D5] bg-[#FFFDF7] p-5">
              <div className="flex items-center justify-between gap-3"><h3 className="font-semibold">Contact details</h3><span className="text-xs text-slate-400">Name: {confidence.name ?? 'review'} · Email: {confidence.email ?? 'review'}</span></div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium">Full name<input value={resume.basics.name} onChange={(event) => updateBasics('name', event.target.value)} className="mt-2 w-full rounded-xl border border-[#D6DCCF] px-3 py-2.5 font-normal outline-none focus:border-[#52765D]" /></label>
                <label className="text-sm font-medium">Email<input type="email" value={resume.basics.email} onChange={(event) => updateBasics('email', event.target.value)} className="mt-2 w-full rounded-xl border border-[#D6DCCF] px-3 py-2.5 font-normal outline-none focus:border-[#52765D]" /></label>
                <label className="text-sm font-medium">Phone<input value={resume.basics.phone} onChange={(event) => updateBasics('phone', event.target.value)} className="mt-2 w-full rounded-xl border border-[#D6DCCF] px-3 py-2.5 font-normal outline-none focus:border-[#52765D]" /></label>
                <label className="text-sm font-medium">Location<input value={resume.basics.location} onChange={(event) => updateBasics('location', event.target.value)} className="mt-2 w-full rounded-xl border border-[#D6DCCF] px-3 py-2.5 font-normal outline-none focus:border-[#52765D]" /></label>
              </div>
              <label className="mt-4 block text-sm font-medium">Links <span className="font-normal text-slate-400">(one per line)</span><textarea rows={3} value={resume.basics.links.join('\n')} onChange={(event) => updateLinks(event.target.value)} className="mt-2 w-full rounded-xl border border-[#D6DCCF] px-3 py-2.5 font-mono text-sm font-normal outline-none focus:border-[#52765D]" /></label>
            </div>

            <div className="rounded-2xl border border-[#E6E2D5] bg-[#FFFDF7] p-5">
              <h3 className="font-semibold">Professional summary</h3>
              <textarea rows={5} value={resume.summary} onChange={(event) => { setJobMatch(null); setPointsImpact(null); setResume((current) => current ? { ...current, summary: event.target.value } : current); }} className="mt-3 w-full rounded-xl border border-[#D6DCCF] px-3 py-2.5 text-sm leading-6 outline-none focus:border-[#52765D]" placeholder="Write a concise professional summary…" />
            </div>

            <div className="rounded-2xl border border-[#E6E2D5] bg-[#FFFDF7] p-5">
              <h3 className="font-semibold">Skills</h3>
              <p className="mt-1 text-xs text-slate-500">Separate skills with commas.</p>
              <textarea rows={3} value={resume.skills.join(', ')} onChange={(event) => { setJobMatch(null); setPointsImpact(null); setResume((current) => current ? { ...current, skills: event.target.value.split(',').map((item) => item.trim()).filter(Boolean) } : current); }} className="mt-3 w-full rounded-xl border border-[#D6DCCF] px-3 py-2.5 text-sm outline-none focus:border-[#52765D]" />
            </div>

            <div className="rounded-2xl border border-[#E6E2D5] bg-[#FFFDF7] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold">Work history & other sections</h3><p className="mt-1 text-sm leading-6 text-slate-500">Edit each entry as a form. Your original extracted content stays available in the advanced editor.</p></div><span className="rounded-full bg-[#F1F4EA] px-3 py-1 text-xs font-semibold text-[#0B2F1E]">Structured editor</span></div>
              <div className="mt-5 space-y-5">
                {SECTION_KEYS.map((key) => {
                  let entries: Record<string, unknown>[] = [];
                  try { entries = JSON.parse(sectionDrafts[key]) as Record<string, unknown>[]; } catch { /* Advanced JSON editor can repair malformed input. */ }
                  return <section key={key} className="border-t border-slate-100 pt-4 first:border-0 first:pt-0">
                    <div className="flex items-center justify-between gap-3"><h4 className="text-sm font-semibold capitalize">{key.replace(/([A-Z])/g, ' $1')} <span className="text-xs font-normal text-slate-400">({entries.length})</span></h4><button type="button" onClick={() => addSectionItem(key)} className="rounded-lg border border-[#E6E2D5] px-3 py-1.5 text-xs font-semibold text-[#0B2F1E] hover:bg-[#F1F4EA]">Add entry</button></div>
                    {entries.length ? <div className="mt-3 space-y-3">{entries.map((entry, index) => <div key={index} className="rounded-xl border border-[#E6E2D5] bg-slate-50/70 p-3">
                      <div className="mb-3 flex items-center justify-between"><p className="text-xs font-semibold text-slate-500">Entry {index + 1}</p><button type="button" onClick={() => removeSectionItem(key, index)} className="text-xs font-medium text-rose-600 hover:text-rose-800">Remove</button></div>
                      <div className="grid gap-3 sm:grid-cols-2">{Object.entries(entry).map(([field, value]) => <label key={field} className="min-w-0 text-xs font-semibold capitalize text-slate-600">{field.replace(/([A-Z])/g, ' $1')}
                        {typeof value === 'boolean' ? <select value={String(value)} onChange={(event) => updateSectionItem(key, index, field, event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#D6DCCF] bg-[#FFFDF7] px-3 py-2 text-sm font-normal"><option value="true">Yes</option><option value="false">No</option></select> : typeof value === 'object' && value !== null ? <textarea rows={2} value={JSON.stringify(value)} onChange={(event) => updateSectionItem(key, index, field, event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#D6DCCF] bg-[#FFFDF7] px-3 py-2 text-sm font-normal" /> : <input value={String(value ?? '')} type={typeof value === 'number' ? 'number' : 'text'} onChange={(event) => updateSectionItem(key, index, field, event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#D6DCCF] bg-[#FFFDF7] px-3 py-2 text-sm font-normal" />}
                      </label>)}</div>
                    </div>)}</div> : <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">No entries yet. Add one to start building this section.</p>}
                  </section>;
                })}
              </div>
              <details className="mt-5 rounded-xl border border-dashed border-[#D6DCCF] p-3"><summary className="cursor-pointer text-xs font-semibold text-slate-600">Advanced JSON editor</summary><p className="mt-2 text-xs text-slate-500">Use this for fields not covered by the form. Each section must remain a JSON array of objects.</p><div className="mt-3 space-y-3">{SECTION_KEYS.map((key) => <label key={key} className="block text-xs font-semibold capitalize">{key.replace(/([A-Z])/g, ' $1')}<textarea spellCheck={false} rows={5} value={sectionDrafts[key]} onChange={(event) => updateSectionDraft(key, event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#D6DCCF] bg-slate-50 px-3 py-2 font-mono text-xs font-normal" /></label>)}</div></details>
            </div>

            </>}
            {currentStep === 3 && <>
            <div className="rounded-2xl border border-[#E1EBD9] bg-[#FFFDF7] p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#103C27]">Live preview</p><h3 className="mt-1 text-lg font-bold text-slate-900">{resume.basics.name || 'Your name'}</h3></div><span className="text-[10px] font-medium text-slate-400">Updates as you edit</span></div>
              <p className="mt-1 text-xs text-slate-500">{[resume.basics.email, resume.basics.phone, resume.basics.location].filter(Boolean).join(' · ')}</p>
              {resume.basics.links.length > 0 && <p className="mt-1 break-words text-xs text-[#0B2F1E]">{resume.basics.links.join(' · ')}</p>}
              {resume.summary && <div className="mt-4 border-t border-[#E6E2D5] pt-3"><h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Summary</h4><p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-slate-700">{resume.summary}</p></div>}
              {resume.skills.length > 0 && <div className="mt-3"><h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Skills</h4><p className="mt-1 text-xs leading-5 text-slate-700">{resume.skills.join(' · ')}</p></div>}
              {SECTION_KEYS.map((key) => { let items: Record<string, unknown>[] = []; try { items = JSON.parse(sectionDrafts[key]) as Record<string, unknown>[]; } catch { /* Invalid drafts are shown in the editor. */ } return items.length ? <div key={key} className="mt-3 border-t border-slate-100 pt-3"><h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{key.replace(/([A-Z])/g, ' $1')}</h4><div className="mt-2 space-y-2">{items.map((item, index) => <div key={index}><p className="text-xs font-semibold text-slate-800">{String(item.role ?? item.degree ?? item.name ?? item.title ?? item.position ?? '')}</p><p className="text-xs text-slate-600">{[item.company, item.institution, item.issuer, item.location, item.startDate, item.endDate].filter(Boolean).map(String).join(' · ')}</p>{item.description ? <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-slate-600">{String(item.description)}</p> : null}</div>)}</div></div> : null; })}
            </div>
            {(() => { try { return <ResumeExportPanel resume={getEditedResume()} />; } catch { return <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Fix invalid section JSON before exporting this draft.</p>; } })()}
            </>}
            {currentStep === 1 && warnings.length > 0 && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5"><p className="text-sm font-semibold text-amber-900">Review notes</p><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-800">{warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul></div>}
            {currentStep === 1 && unassignedBlocks.length > 0 && <details className="rounded-2xl border border-[#E6E2D5] bg-[#FFFDF7] p-5"><summary className="cursor-pointer text-sm font-semibold">Unclassified content ({unassignedBlocks.length} blocks)</summary><div className="mt-4 space-y-3">{unassignedBlocks.map((block) => <p key={block.blockId} className="border-l-2 border-[#E6E2D5] pl-3 text-sm leading-6 text-slate-600">{block.text}</p>)}</div></details>}
            {currentStep === 3 && sourceFile && <p className="text-xs text-slate-500">Original file stored privately: {sourceFile.name}</p>}
            <div className="flex justify-end"><button type="button" onClick={saveResume} disabled={busy} className="rounded-full bg-[#103C27] px-5 py-3 text-sm font-semibold text-[#FFFDF7] hover:bg-[#0B2F1E] disabled:opacity-60">{busy ? 'Saving…' : guestMode ? 'Save draft locally' : 'Confirm & save resume'}</button></div>
          </section>}
          {hasDraft && !parsing && <div className="mt-8 flex items-center justify-between gap-3 border-t border-[#E6E2D5] pt-5">
            <button type="button" onClick={() => setCurrentStep((step) => Math.max(0, step - 1))} disabled={currentStep === 0}
              className="rounded-full border border-[#D6DCCF] px-5 py-2.5 text-sm font-semibold text-[#103C27] transition hover:bg-[#E1EBD9] disabled:opacity-40">Back</button>
            <span className="text-xs text-[#718075]">Step {currentStep + 1} of 4 · {["Upload","Review","Improve","Export"][currentStep]}</span>
            {currentStep < 3
              ? <button type="button" onClick={() => setCurrentStep((step) => Math.min(3, step + 1))} className="rounded-full bg-[#103C27] px-5 py-2.5 text-sm font-semibold text-[#FFFDF7] transition hover:bg-[#0B2F1E]">Continue</button>
              : <button type="button" onClick={saveResume} disabled={busy} className="rounded-full bg-[#103C27] px-5 py-2.5 text-sm font-semibold text-[#FFFDF7] transition hover:bg-[#0B2F1E] disabled:opacity-50">{busy ? 'Saving…' : guestMode ? 'Save draft locally' : 'Save resume'}</button>}
          </div>}
        </section>

        <aside className="space-y-4 lg:pt-2">
          <div className="rounded-3xl bg-[#103C27] p-6 text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D8E98A]">Your workspace</p>
            <h2 className="mt-3 text-2xl font-semibold">{savedResumes.length} saved {savedResumes.length === 1 ? 'resume' : 'resumes'}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">{guestMode ? 'Drafts are stored only in this browser. Sign in to enable secure cloud storage.' : 'Your drafts are private to your account. Open one to continue editing.'}</p>
          </div>
          <div className="rounded-3xl border border-[#E6E2D5] bg-[#FFFDF7] p-5">
            <h2 className="font-semibold">Saved resumes</h2>
            {savedResumes.length ? <ul className="mt-4 space-y-2">{savedResumes.map((item) => <li key={item.id} className="rounded-xl border border-slate-100 p-3">
              <button type="button" disabled={busy} onClick={() => openSavedResume(item.id)} className="block w-full text-left"><span className="block truncate text-sm font-semibold">{item.title}</span><span className="mt-1 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">{guestMode ? 'LOCAL' : item.parentResumeId ? 'VARIANT' : 'MASTER'}</span><span className="mt-1 block text-xs text-slate-400">Updated {new Date(item.updatedAt ?? '').toLocaleDateString()}</span></button>
              <button type="button" disabled={busy} onClick={() => deleteResume(item.id)} className="mt-2 text-xs text-rose-600 hover:text-rose-800">Delete</button>
            </li>)}</ul> : <p className="mt-3 text-sm leading-6 text-slate-500">No saved resumes yet. Upload a file to create your first draft.</p>}
          </div>
          {activeResumeId && !guestMode && <div className="rounded-3xl border border-[#E6E2D5] bg-[#FFFDF7] p-5">
            <h2 className="font-semibold">Version history</h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">Every save creates a snapshot. Restoring an older version adds a new version; it never deletes later history.</p>
            {resumeVersions.length ? <ol className="mt-4 space-y-3">{resumeVersions.map((item) => <li key={item.id} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0">
              <div><p className="text-sm font-medium">Version {item.version}</p><p className="text-xs text-slate-400">{new Date(item.createdAt).toLocaleString()}</p></div>
              <button type="button" disabled={busy || item.version === resumeVersions[0]?.version} onClick={() => restoreResumeVersion(item.id)} className="shrink-0 text-xs font-semibold text-[#103C27] hover:text-[#103C27] disabled:opacity-40">Restore</button>
            </li>)}</ol> : <p className="mt-3 text-sm text-slate-500">No saved snapshots yet.</p>}
          </div>}
          <div className="rounded-3xl border border-[#E6E2D5] bg-[#FFFDF7] p-5">
            <p className="text-sm font-semibold">Built on evidence</p>
            <p className="mt-2 text-sm leading-6 text-slate-500">Roviq keeps uncertain content visible and does not invent employers, dates, qualifications or achievements.</p>
          </div>
          <p className="px-2 text-xs leading-5 text-slate-400">{guestMode ? 'Guest preview: resume drafts are stored in this browser only. Original files are not uploaded.' : 'Original files are uploaded to a private Supabase Storage bucket. Resume data is stored in PostgreSQL.'}</p>
        </aside>
      </div>
          </div>
        </div>
      </div>
    </main>
  );
}
