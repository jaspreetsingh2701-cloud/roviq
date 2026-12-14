'use client';

interface WorkspaceSidebarProps {
  guestMode: boolean;
  email?: string;
  busy: boolean;
  onSignOut: () => void;
}

const NAV_ITEMS = [
  { label: 'Dashboard', icon: 'grid' },
  { label: 'Resume Builder', icon: 'file', active: true },
  { label: 'ATS Check', icon: 'chart' },
  { label: 'Tailor Resume', icon: 'edit' },
  { label: 'Templates', icon: 'template' },
  { label: 'Cover Letter', icon: 'mail' },
] as const;

function NavIcon({ name }: { name: (typeof NAV_ITEMS)[number]['icon'] }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
    file: <><path d="M7 3.5h7l4 4V20a1 1 0 0 1-1 1H7a2 2 0 0 1-2-2V5.5a2 2 0 0 1 2-2Z"/><path d="M14 3.5V8h4M8 12h8M8 16h8"/></>,
    chart: <><path d="M4 19V5m0 14h16M7 15l4-4 3 2 5-6"/><path d="M16 7h3v3"/></>,
    edit: <path d="m14 4 6 6M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z"/>,
    template: <><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h8M8 15h5"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true">{paths[name]}</svg>;
}

export function WorkspaceSidebar({ guestMode, email, busy, onSignOut }: WorkspaceSidebarProps) {
  return <aside className="roviq-sidebar">
    <a href="/" className="roviq-brand" aria-label="Roviq home"><span className="roviq-brand-mark">r.</span><span>roviq</span></a>
    <div className="roviq-sidebar-label">WORKSPACE</div>
    <nav className="roviq-nav" aria-label="Workspace navigation">
      {NAV_ITEMS.map((item) => item.active
        ? <a key={item.label} href="/workspace" aria-current="page" className="roviq-nav-item is-active"><NavIcon name={item.icon}/>{item.label}</a>
        : <div key={item.label} className="roviq-nav-item is-unavailable" aria-disabled="true" title="This workspace is being designed"><NavIcon name={item.icon}/>{item.label}<span className="roviq-nav-soon">Soon</span></div>)}
    </nav>
    <div className="roviq-sidebar-bottom">
      <div className="roviq-sidebar-note"><span className="roviq-note-dot"/>Your work is saved privately</div>
      {guestMode ? <span className="roviq-account-pill">Guest workspace · Local only</span> : <div className="roviq-account-row"><span className="roviq-avatar">{(email?.[0] ?? 'R').toUpperCase()}</span><span className="roviq-account-email">{email}</span><button type="button" onClick={onSignOut} disabled={busy} aria-label="Sign out">↗</button></div>}
    </div>
  </aside>;
}
