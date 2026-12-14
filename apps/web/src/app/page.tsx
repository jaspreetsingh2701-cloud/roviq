const steps = [
  { number: '01 / FIND', title: 'Find a real fit', body: 'Explore fresh roles with experience-level labels, a quick eligibility check, and a match score that helps you focus.', link: 'Explore role matching', href: '#tools', icon: '⌕' },
  { number: '02 / TAILOR', title: 'Make your resume relevant', body: 'Bring your strongest, most relevant experience forward. Every improvement should stay grounded in your own facts.', link: 'See the resume workspace', href: '/workspace', icon: '▤' },
  { number: '03 / PREPARE', title: 'Walk in prepared', body: 'Practise likely questions from the job description and your experience, one interview round at a time.', link: 'Preview interview prep', href: '#tools', icon: '▣' },
];

const tools = [
  { icon: '◎', title: 'Know where you stand before you apply', body: 'Check role requirements against your profile, from experience and degree to level, location, and CGPA.', detail: 'Role fit · eligibility · requirements', tone: 'sage' },
  { icon: '◉', title: 'See the next resume improvement', body: 'Simple, specific pointers show where your experience can shine more clearly.', detail: 'Before 68 → After 85', tone: 'plain' },
  { icon: '☷', title: 'Keep every application in view', body: 'Save a role, track where you applied, and see which conversations need a follow-up.', detail: 'Saved · Interview · Offer', tone: 'plain' },
  { icon: '▣', title: 'Practise what matters most', body: 'Role-specific interview prompts help you shape honest answers from projects you have actually built.', detail: 'Project deep-dive · Technical round', tone: 'plain' },
  { icon: '✳', title: 'Build the skill gap with a plan', body: 'Turn a missing skill into a small learning path, with a project idea to show what you know.', detail: 'Skill gap → practical roadmap', tone: 'plain' },
];

const faqs = [
  ['How does Roviq find jobs?', 'Roviq is designed to help you assess role fit and organise your search. Role discovery and matching should be treated as decision support—not a promise of interviews or offers.'],
  ['Will my resume include skills I don’t have?', 'No. Roviq is built around evidence-first editing. It helps you present experience clearly without inventing skills, employers, dates, or achievements.'],
  ['Are these the company’s actual interview questions?', 'No. Practice prompts are generated from the role description and your own experience. They are preparation aids, not leaked or guaranteed interview questions.'],
  ['Who is the toolkit for?', 'From freshers to senior professionals who want a calmer, more structured way to search, tailor a resume, and prepare.'],
];

function Arrow({ light = false }: { light?: boolean }) {
  return <span aria-hidden="true" className={light ? 'arrow arrow-light' : 'arrow'}>↗</span>;
}

export default function HomePage() {
  return (
    <main className="landing">
      <div className="announcement">✦ &nbsp; FOR JOB SEEKERS IN INDIA · FRESHER TO SENIOR</div>
      <header className="site-header">
        <a href="/" className="brand" aria-label="Roviq home"><span className="brand-mark">r</span><span>roviq</span></a>
        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="#how-it-works">How it works</a><a href="#tools">Free tools</a><a href="#why-roviq">Why Roviq</a><a href="#faqs">FAQs</a>
        </nav>
        <a className="button button-primary header-cta" href="/workspace">Explore Roviq <Arrow light /></a>
      </header>

      <section className="hero section-shell">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-spark">✳</span> A CALMER WAY TO JOB HUNT</span>
          <h1>Find the right<br/>role. <em>Be ready<br/>for it.</em></h1>
          <p className="hero-description">Find better-fit jobs, tailor your resume with the facts that are yours, and walk into interviews prepared.</p>
          <div className="hero-actions"><a className="button button-primary" href="/workspace">See how it works <Arrow light /></a><a className="button button-secondary" href="#tools">Explore the toolkit</a></div>
          <p className="micro-note">◎ &nbsp; Free to start · Your experience stays yours</p>
        </div>
        <div className="hero-visual" aria-label="Illustration of the Roviq workspace">
          <div className="orbit orbit-one"></div><div className="orbit orbit-two"></div>
          <div className="workspace-window">
            <div className="window-top"><span className="mini-brand"><span className="brand-mark mini">r</span> roviq workspace</span><span className="window-dots">•••</span></div>
            <div className="workspace-layout">
              <div className="workspace-rail"><span>⌕</span><span>▦</span><span>◷</span><span>▧</span></div>
              <div className="workspace-content">
                <div className="workspace-welcome"><div><small>Your next move starts here</small><strong>Good morning, Asha</strong></div><span className="profile-pill">● Profile ready</span></div>
                <div className="workspace-subhead"><strong>Fresh roles that fit</strong><small>Updated recently</small></div>
                {['Product Designer','Software Engineer','SDE Intern'].map((role,i)=><div className="role-row" key={role}><span className={'role-icon role-icon-'+i}>{['R','G','A'][i]}</span><span className="role-meta"><strong>{role}</strong><small>{['Bengaluru · 4–7 yrs','Gurugram · 3–6 yrs','Pune · Entry level'][i]}</small></span><strong className="match-score">{['86','78','71'][i]}%<small>match</small></strong></div>)}
                <div className="workspace-footer">Your next step <span>Review top matches →</span></div>
              </div>
            </div>
          </div>
          <div className="score-float"><span className="score-ring">85</span><span><strong>ATS score improved</strong><small>Based on your real experience</small></span><span className="trend">↗</span></div>
        </div>
      </section>

      <section className="proof-strip section-shell" aria-label="Roviq highlights">
        <div><strong>55+</strong><span>company career pages<br/>in the sample list</span></div><div><strong>6 hrs</strong><span>between saved job<br/>and next review</span></div><div><strong>3 free</strong><span>tailored resumes each<br/>month in the concept</span></div>
        <div className="audience-row"><span>Made for every next step</span>{['Freshers','Mid-level seekers','Career switchers','Developers','Analysts','Senior talent'].map(x=><span className="audience-chip" key={x}>{x}</span>)}</div>
      </section>

      <section className="journey-section" id="how-it-works">
        <div className="section-shell">
          <div className="section-heading heading-dark"><h2>From first search to <em>interview-<br className="mobile-break"/>ready.</em></h2><p>One profile, a more thoughtful job search, and practical preparation for the opportunities that feel right.</p></div>
          <div className="step-grid">{steps.map((step)=><article className="step-card" key={step.number}><div className="step-card-top"><span>{step.number}</span><span className="step-icon">{step.icon}</span></div><h3>{step.title}</h3><p>{step.body}</p><a href={step.href}>{step.link} <span>→</span></a></article>)}</div>
        </div>
      </section>

      <section className="tools-section section-shell" id="tools">
        <div className="section-heading"><h2>Small tools for <em>big next steps.</em></h2><p>Less juggling tabs. More time spent on the work that actually moves your search forward.</p></div>
        <div className="tool-grid">
          <article className="tool-card tool-card-feature"><div className="tool-copy"><span className="tool-icon">{tools[0].icon}</span><h3>{tools[0].title}</h3><p>{tools[0].body}</p></div><div className="eligibility-preview"><div><strong>Backend Developer · Bengaluru</strong><span className="fit-tag">✓ Looks like a fit</span></div><p>Experience <b>3–5 years · Your profile</b></p><p>Graduation year <b>2021–2024</b></p><p>Degree / branch <b>Matches your profile</b></p></div></article>
          {tools.slice(1).map((tool,i)=><article className="tool-card" key={tool.title}><span className="tool-icon">{tool.icon}</span><h3>{tool.title}</h3><p>{tool.body}</p>{i===0?<div className="score-preview"><div><small>Before</small><strong>68</strong><small>ATS score</small></div><span>→</span><div><small>Improved</small><strong>85</strong><small>Based on evidence</small></div></div>:<div className="tool-detail">{tool.detail}</div>}</article>)}
        </div>
      </section>

      <section className="truth-section" id="why-roviq"><div className="section-shell truth-inner"><div><h2>Better words.<br/><em>Never new facts.</em></h2><p>Your resume should sound like you on your best day—not like someone else. The Roviq concept puts honesty at the centre of every edit.</p><ul><li>◎ &nbsp; No invented numbers, skills or achievements.</li><li>◎ &nbsp; Missing skills are surfaced for your approval.</li><li>◎ &nbsp; Your profile and work stay yours to manage.</li></ul></div><div className="truth-checklist"><div className="checklist-head"><strong>Resume facts check</strong><small>Review before you export</small></div>{['Your role and responsibilities','Verified skills matching your history','Dates backed by your resume','No claims beyond your experience'].map(item=><div className="check-row" key={item}><span>✓</span><strong>{item}</strong><small>Evidence present</small></div>)}</div></div></section>

      <section className="faq-section section-shell" id="faqs"><div className="faq-intro"><h2>A little more<br/><em>clarity.</em></h2><p>What to expect from a job-search companion that keeps your story yours.</p></div><div className="faq-list">{faqs.map(([question,answer])=><details key={question}><summary>{question}<span>⌄</span></summary><p>{answer}</p></details>)}</div></section>

      <section className="closing-cta section-shell"><div><h2>Your next role is worth a<br/><em>clearer path.</em></h2><p>Find it, show your best work, and prepare for the conversations ahead.</p></div><a className="button button-lime" href="/workspace">Explore the 3-step flow <Arrow /></a><span className="cta-orbit"></span></section>
      <footer className="site-footer"><a href="/" className="brand brand-footer"><span className="brand-mark">r</span><span>roviq</span></a><span>Clearer careers. Honest progress.</span><div><a href="/design-system">Design system</a><a href="/workspace">Workspace</a></div><small>© {new Date().getFullYear()} Roviq</small></footer>
    </main>
  );
}
