import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { Resume } from '@roviq/resume-schema';
import { matchResumeToJobDescription } from '../src/job-match.js';

function createResume(overrides: Partial<Resume> = {}): Resume {
  return {
    schemaVersion: '1.0',
    basics: { name: 'Alex Candidate', email: 'alex@example.com', phone: '', location: '', links: [] },
    summary: 'Frontend engineer building accessible web applications with React and TypeScript.',
    skills: ['React', 'TypeScript', 'Next.js', 'Jest'],
    experience: [{
      title: 'Senior Engineer',
      company: 'Example Inc.',
      description: 'Built Node.js services and GraphQL APIs for internal products.',
    }],
    education: [],
    certifications: [],
    projects: [],
    customSections: [],
    ...overrides,
  };
}

const description = 'We are looking for a frontend engineer with required React, TypeScript, Next.js and Node.js experience. ' +
  'Must have experience with AWS and Docker. GraphQL is preferred. Strong collaboration and communication are expected.';

test('matches skills directly and reports narrative-only evidence as partial', () => {
  const report = matchResumeToJobDescription(createResume(), description);
  const totalWeight = report.requirements.reduce((total, item) => total + item.weight, 0);
  const earnedWeight = report.requirements.reduce((total, item) => total + (item.status === 'matched' ? item.weight : item.status === 'partial' ? item.weight * 0.5 : 0), 0);
  assert.equal(report.score, Math.round((earnedWeight / totalWeight) * 100));
  assert.equal(report.requirements.find((item) => item.term === 'React')?.status, 'matched');
  assert.equal(report.requirements.find((item) => item.term === 'Node.js')?.status, 'partial');
  assert.equal(report.requirements.find((item) => item.term === 'AWS')?.status, 'missing');
  assert.equal(report.requirements.find((item) => item.term === 'GraphQL')?.priority, 'preferred');
  assert.ok(report.requirements.find((item) => item.term === 'Node.js')?.evidence.includes('experience[0]'));
});

test('returns deterministic output and does not mutate resume data', () => {
  const resume = createResume();
  const before = structuredClone(resume);
  assert.deepEqual(matchResumeToJobDescription(resume, description), matchResumeToJobDescription(resume, description));
  assert.deepEqual(resume, before);
});

test('ignores terms outside the curated catalog and reports an empty match set', () => {
  const report = matchResumeToJobDescription(createResume(), 'A senior professional with deep expertise in an uncommon proprietary platform and stakeholder alignment.');
  assert.equal(report.score, 0);
  assert.equal(report.requirements.length, 0);
  assert.equal(report.counts.missing, 0);
});

test('rejects descriptions that are too short to provide useful context', () => {
  assert.throws(() => matchResumeToJobDescription(createResume(), 'React developer role.'), /at least 80 characters/);
});

test('does not match JavaScript as Java', () => {
  const report = matchResumeToJobDescription(
    createResume({ skills: ['JavaScript'] }),
    'Required Java experience is essential for this role. The team also uses Java-based backend services.',
  );
  assert.equal(report.requirements.find((item) => item.term === 'Java')?.status, 'missing');
});
