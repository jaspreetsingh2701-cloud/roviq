// App Router pages are Server Components by default.
// This static M0 page needs no client-side state, effects, or browser event handlers.
export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-20">
      <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Resume Intelligence</p>
      <h1 className="text-5xl font-semibold tracking-tight text-slate-950">Roviq</h1>
      <p className="mt-3 text-xl text-slate-600">Resumes, refined.</p>
      <p className="mt-8 max-w-xl leading-7 text-slate-600">Build, analyse, and improve your resume with transparent, evidence-based checks. No AI dependency. No invented experience. Just clear, explainable feedback.</p>
      {/* Keep the initial route intentionally small: M0 verifies the app shell, not product workflows. */}
      <p className="mt-10 text-sm text-slate-400">Engineering foundation · M0</p>
    </main>
  );
}
