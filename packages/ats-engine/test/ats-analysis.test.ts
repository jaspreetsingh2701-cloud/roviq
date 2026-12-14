import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { Resume } from '@roviq/resume-schema';
import { analyzeResume } from '../src/index.js';

function createResume(overrides: Partial<Resume> = {}): Resume {
  const base: Resume = {
    schemaVersion: '1.0',
    basics: {
      name: 'Alex Candidate',
      email: 'alex@example.com',
      phone: '+1 555 123 4567',
      location: 'New York, USA',
      links: [],
    },
    summary:
      'Senior software engineer with experience building reliable web platforms and leading cross-functional delivery teams.',
    skills: [
      'TypeScript',
      'React',
      'Node.js',
      'PostgreSQL',
      'AWS',
      'Accessibility',
      'Testing',
      'CI/CD',
      'GraphQL',
      'Leadership',
    ],
    experience: [
      {
        title: 'Senior Engineer',
        company: 'Example Inc.',
        startDate: '2021',
        endDate: 'Present',
        description:
          'Led a team of 6 engineers to improve application performance by 35%. Built accessible React features, reduced deployment time by 20%, and improved test coverage across critical workflows.',
      },
    ],
    education: [{ institution: 'Example University', degree: 'BSc Computer Science' }],
    certifications: [{ name: 'Cloud Practitioner', issuer: 'Example' }],
    projects: [{ name: 'Developer Platform', description: 'Built an internal developer platform.' }],
    customSections: [],
  };

  return { ...base, ...overrides };
}

test('returns a reproducible 100-point report for a complete resume', () => {
  const first = analyzeResume(createResume());
  const second = analyzeResume(createResume());

  assert.equal(first.score, 100);
  assert.equal(first.maxScore, 100);
  assert.equal(first.band, 'strong');
  assert.deepEqual(first, second);
  assert.equal(first.findings.length, 0);
});

test('reports missing contact information with evidence and point impact', () => {
  const resume = createResume({
    basics: {
      name: '',
      email: 'invalid',
      phone: '',
      location: '',
      links: [],
    },
  });
  const report = analyzeResume(resume);

  assert.equal(report.score, 85);
  assert.ok(report.findings.some((finding) => finding.code === 'contact.name'));
  assert.ok(
    report.findings.some(
      (finding) => finding.code === 'contact.email' && finding.pointsImpact === 5,
    ),
  );
});

test('does not award points for empty experience sections', () => {
  const report = analyzeResume(createResume({ experience: [] }));

  assert.ok(report.findings.some((finding) => finding.code === 'experience.present'));
  assert.ok(report.findings.some((finding) => finding.code === 'experience.detail'));
  assert.equal(report.dimensions.find((item) => item.label === 'Work experience')?.score, 0);
});

test('reports missing measurable outcomes without inventing evidence', () => {
  const report = analyzeResume(
    createResume({
      experience: [
        {
          title: 'Engineer',
          company: 'Example',
          startDate: '2020',
          description:
            'Built web applications and maintained internal services for multiple teams.',
        },
      ],
    }),
  );

  const finding = report.findings.find((item) => item.code === 'experience.outcomes');
  assert.ok(finding);
  assert.equal(finding.pointsImpact, 5);
  assert.deepEqual(finding.evidence, ['experience[].description']);
});

test('scores projects and certifications independently', () => {
  const report = analyzeResume(createResume({ projects: [], certifications: [] }));
  const supporting = report.dimensions.find((item) => item.label === 'Supporting sections');

  assert.deepEqual(supporting, {
    id: 'supporting-sections',
    label: 'Supporting sections',
    score: 0,
    maxScore: 10,
  });
});

test('detects duplicate skills without changing the source resume', () => {
  const resume = createResume({ skills: ['React', 'React', 'TypeScript'] });
  const report = analyzeResume(resume);

  assert.ok(report.findings.some((finding) => finding.code === 'quality.duplicate-skills'));
  assert.deepEqual(resume.skills, ['React', 'React', 'TypeScript']);
});

test('flags placeholder content', () => {
  const report = analyzeResume(createResume({ summary: 'Your name and experience go here.' }));

  assert.ok(report.findings.some((finding) => finding.code === 'quality.placeholders'));
});

test('exposes the limits of a content-only score', () => {
  const report = analyzeResume(createResume());

  assert.equal(report.scoreType, 'content-readiness');
  assert.ok(report.limitations.some((item) => item.includes('No job description')));
  assert.ok(report.limitations.some((item) => item.includes('Visual layout')));
});

test('handles a minimal resume without throwing', () => {
  const report = analyzeResume(
    createResume({
      basics: { name: '', email: '', phone: '', location: '', links: [] },
      summary: '',
      skills: [],
      experience: [],
      education: [],
      certifications: [],
      projects: [],
      customSections: [],
    }),
  );

  assert.equal(report.score, 0);
  assert.equal(report.band, 'needs-work');
  assert.ok(report.findings.length > 0);
});
