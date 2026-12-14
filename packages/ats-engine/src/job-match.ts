import type { Resume } from '@roviq/resume-schema';

export const JD_MATCH_VERSION = '1.0.0' as const;
export type JobMatchStatus = 'matched' | 'partial' | 'missing';
export type JobRequirementPriority = 'required' | 'preferred';

export interface JobMatchItem {
  readonly term: string;
  readonly category: string;
  readonly priority: JobRequirementPriority;
  readonly status: JobMatchStatus;
  readonly weight: number;
  readonly evidence: readonly string[];
  readonly matchedText: readonly string[];
}

export interface JobMatchReport {
  readonly version: typeof JD_MATCH_VERSION;
  readonly score: number;
  readonly maxScore: 100;
  readonly band: 'strong' | 'moderate' | 'limited' | 'low';
  readonly counts: {
    readonly matched: number;
    readonly partial: number;
    readonly missing: number;
    readonly required: number;
    readonly preferred: number;
  };
  readonly requirements: readonly JobMatchItem[];
  readonly limitations: readonly string[];
}

interface CatalogEntry {
  readonly term: string;
  readonly category: string;
  readonly aliases: readonly string[];
}

const CATALOG: readonly CatalogEntry[] = [
  { term: 'JavaScript', category: 'Languages', aliases: ['javascript', 'js', 'ecmascript'] },
  { term: 'TypeScript', category: 'Languages', aliases: ['typescript', 'ts'] },
  { term: 'Java', category: 'Languages', aliases: ['java'] },
  { term: 'Python', category: 'Languages', aliases: ['python', 'python3'] },
  { term: 'C#', category: 'Languages', aliases: ['c#', 'c sharp'] },
  { term: 'React', category: 'Frontend', aliases: ['react', 'react.js', 'reactjs'] },
  { term: 'Next.js', category: 'Frontend', aliases: ['next.js', 'nextjs'] },
  { term: 'Angular', category: 'Frontend', aliases: ['angular', 'angularjs'] },
  { term: 'Vue', category: 'Frontend', aliases: ['vue', 'vue.js', 'vuejs'] },
  { term: 'HTML', category: 'Frontend', aliases: ['html', 'html5'] },
  { term: 'CSS', category: 'Frontend', aliases: ['css', 'css3'] },
  { term: 'Tailwind CSS', category: 'Frontend', aliases: ['tailwind', 'tailwind css'] },
  { term: 'Redux', category: 'Frontend', aliases: ['redux', 'redux toolkit'] },
  { term: 'Zustand', category: 'Frontend', aliases: ['zustand'] },
  { term: 'Accessibility', category: 'Frontend', aliases: ['accessibility', 'wcag', 'web accessibility', 'a11y'] },
  { term: 'Node.js', category: 'Backend', aliases: ['node.js', 'nodejs', 'node'] },
  { term: 'NestJS', category: 'Backend', aliases: ['nestjs', 'nest.js'] },
  { term: 'Express', category: 'Backend', aliases: ['express', 'express.js', 'expressjs'] },
  { term: 'FastAPI', category: 'Backend', aliases: ['fastapi', 'fast api'] },
  { term: 'REST API', category: 'Backend', aliases: ['rest api', 'restful api'] },
  { term: 'GraphQL', category: 'Backend', aliases: ['graphql'] },
  { term: 'Apollo Client', category: 'Backend', aliases: ['apollo client'] },
  { term: 'Microservices', category: 'Architecture', aliases: ['microservices', 'microservice architecture'] },
  { term: 'Micro-frontends', category: 'Architecture', aliases: ['micro-frontends', 'micro frontends', 'module federation'] },
  { term: 'System Design', category: 'Architecture', aliases: ['system design', 'software architecture'] },
  { term: 'Redis', category: 'Data', aliases: ['redis'] },
  { term: 'PostgreSQL', category: 'Data', aliases: ['postgresql', 'postgres'] },
  { term: 'MySQL', category: 'Data', aliases: ['mysql'] },
  { term: 'MongoDB', category: 'Data', aliases: ['mongodb', 'mongo db'] },
  { term: 'Prisma', category: 'Data', aliases: ['prisma orm', 'prisma'] },
  { term: 'SQL', category: 'Data', aliases: ['sql'] },
  { term: 'AWS', category: 'Cloud', aliases: ['aws', 'amazon web services'] },
  { term: 'Azure', category: 'Cloud', aliases: ['azure', 'microsoft azure'] },
  { term: 'GCP', category: 'Cloud', aliases: ['gcp', 'google cloud', 'google cloud platform'] },
  { term: 'Docker', category: 'Cloud', aliases: ['docker', 'containerization'] },
  { term: 'Kubernetes', category: 'Cloud', aliases: ['kubernetes', 'k8s'] },
  { term: 'CI/CD', category: 'Delivery', aliases: ['ci/cd', 'continuous integration', 'continuous delivery', 'continuous deployment'] },
  { term: 'GitHub Actions', category: 'Delivery', aliases: ['github actions'] },
  { term: 'Jenkins', category: 'Delivery', aliases: ['jenkins'] },
  { term: 'Turborepo', category: 'Tooling', aliases: ['turborepo', 'turbo repo'] },
  { term: 'Webpack', category: 'Tooling', aliases: ['webpack'] },
  { term: 'Vite', category: 'Tooling', aliases: ['vite'] },
  { term: 'Jest', category: 'Testing', aliases: ['jest'] },
  { term: 'Vitest', category: 'Testing', aliases: ['vitest'] },
  { term: 'Playwright', category: 'Testing', aliases: ['playwright'] },
  { term: 'Cypress', category: 'Testing', aliases: ['cypress'] },
  { term: 'React Testing Library', category: 'Testing', aliases: ['react testing library', 'testing library'] },
  { term: 'Storybook', category: 'Testing', aliases: ['storybook'] },
  { term: 'Agile', category: 'Ways of working', aliases: ['agile', 'scrum'] },
  { term: 'Leadership', category: 'Ways of working', aliases: ['technical leadership', 'team leadership', 'people leadership'] },
  { term: 'Mentoring', category: 'Ways of working', aliases: ['mentoring', 'mentor'] },
  { term: 'Performance Optimization', category: 'Engineering practices', aliases: ['performance optimization', 'performance tuning', 'web performance'] },
  { term: 'Security', category: 'Engineering practices', aliases: ['application security', 'web security', 'security best practices'] },
  { term: 'Responsive Design', category: 'Frontend', aliases: ['responsive design', 'mobile-first'] },
  { term: 'Figma', category: 'Design collaboration', aliases: ['figma'] },
];

const REQUIRED_CUE = /\b(required|must-have|must|required qualification|minimum qualification|you will need|need to have)\b/i;
const PREFERRED_CUE = /\b(preferred|nice to have|good to have|bonus|desirable)\b/i;

function escapeRegExp(value: string): string {
  return value.replace(/[.+/]/g, '\\$&');
}

function containsAlias(text: string, alias: string): boolean {
  const pattern = new RegExp('(^|[^a-z0-9+#])' + escapeRegExp(alias.toLowerCase()) + '($|[^a-z0-9+#])', 'i');
  return pattern.test(text.toLowerCase());
}

function collectText(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(collectText);
  if (value && typeof value === 'object') return Object.values(value).flatMap(collectText);
  return [];
}

function findEvidence(resume: Resume, aliases: readonly string[]) {
  const skillMatches = resume.skills.filter((skill) =>
    aliases.some((alias) => containsAlias(skill, alias)),
  );
  const sections: { path: string; text: string }[] = [
    { path: 'summary', text: resume.summary },
    ...resume.experience.map((item, index) => ({ path: 'experience[' + index + ']', text: collectText(item).join(' ') })),
    ...resume.projects.map((item, index) => ({ path: 'projects[' + index + ']', text: collectText(item).join(' ') })),
    ...resume.education.map((item, index) => ({ path: 'education[' + index + ']', text: collectText(item).join(' ') })),
    ...resume.certifications.map((item, index) => ({ path: 'certifications[' + index + ']', text: collectText(item).join(' ') })),
  ];
  return {
    skillMatches,
    narrativeMatches: sections.filter((section) =>
      aliases.some((alias) => containsAlias(section.text, alias)),
    ),
  };
}

/** Deterministic comparison using a curated term catalog; it does not infer unstated skills. */
export function matchResumeToJobDescription(resume: Resume, jobDescription: string): JobMatchReport {
  const description = jobDescription.trim();
  if (description.length < 80) {
    throw new Error('Add a job description with at least 80 characters to run matching.');
  }

  const requirements: JobMatchItem[] = CATALOG.flatMap((entry) => {
    const aliases = entry.aliases.filter((alias) => containsAlias(description, alias));
    if (aliases.length === 0) return [];
    const firstIndex = Math.min(...aliases.map((alias) => description.toLowerCase().indexOf(alias)));
    const previousBoundary = Math.max(description.lastIndexOf('.', firstIndex), description.lastIndexOf(';', firstIndex), description.lastIndexOf('\\n', firstIndex));
    const nextCandidates = ['.', ';', '\\n'].map((mark) => description.indexOf(mark, firstIndex)).filter((index) => index >= 0);
    const nextBoundary = nextCandidates.length ? Math.min(...nextCandidates) : description.length;
    const context = description.slice(previousBoundary + 1, nextBoundary);
    const priority: JobRequirementPriority = PREFERRED_CUE.test(context) && !REQUIRED_CUE.test(context) ? 'preferred' : 'required';
    const evidence = findEvidence(resume, entry.aliases);
    const status: JobMatchStatus = evidence.skillMatches.length > 0
      ? 'matched'
      : evidence.narrativeMatches.length > 0
        ? 'partial'
        : 'missing';
    return [{
      term: entry.term,
      category: entry.category,
      priority,
      status,
      weight: priority === 'required' ? 2 : 1,
      evidence: evidence.skillMatches.length > 0 ? ['skills'] : evidence.narrativeMatches.map((item) => item.path),
      matchedText: [...evidence.skillMatches, ...evidence.narrativeMatches.map((item) => item.path)],
    }];
  });

  const totalWeight = requirements.reduce((total, item) => total + item.weight, 0);
  const earnedWeight = requirements.reduce((total, item) =>
    total + (item.status === 'matched' ? item.weight : item.status === 'partial' ? item.weight * 0.5 : 0), 0);
  const score = totalWeight === 0 ? 0 : Math.round((earnedWeight / totalWeight) * 100);
  const counts = {
    matched: requirements.filter((item) => item.status === 'matched').length,
    partial: requirements.filter((item) => item.status === 'partial').length,
    missing: requirements.filter((item) => item.status === 'missing').length,
    required: requirements.filter((item) => item.priority === 'required').length,
    preferred: requirements.filter((item) => item.priority === 'preferred').length,
  };

  return {
    version: JD_MATCH_VERSION,
    score,
    maxScore: 100,
    band: score >= 80 ? 'strong' : score >= 60 ? 'moderate' : score >= 35 ? 'limited' : 'low',
    counts,
    requirements,
    limitations: [
      'Matching uses a curated keyword and synonym catalog; requirements outside the catalog are not evaluated.',
      'A direct skills-list match is marked matched; a mention elsewhere in the resume is partial evidence and needs human review.',
      'A missing term means no catalog alias was found. It does not prove the candidate lacks that capability.',
      'The score measures catalog coverage only. It does not predict ATS ranking, interview selection or hiring outcomes.',
      'Review every result. Do not add a skill unless it accurately reflects your experience.',
    ],
  };
}
