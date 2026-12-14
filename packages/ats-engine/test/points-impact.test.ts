import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { Resume } from '@roviq/resume-schema';
import { previewAtsPointsImpact } from '../src/points-impact.js';

function createResume(summary: string): Resume {
  return {
    schemaVersion: '1.0',
    basics: {
      name: 'Alex Candidate',
      email: 'alex@example.com',
      phone: '+1 555 123 4567',
      location: 'New York',
      links: [],
    },
    summary,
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
}

test('shows improved checks and score delta without mutating either resume', () => {
  const before = createResume('');
  const after = createResume(
    'Senior software engineer with experience building reliable web platforms and leading cross-functional delivery teams.',
  );
  const beforeSnapshot = structuredClone(before);
  const afterSnapshot = structuredClone(after);
  const impact = previewAtsPointsImpact(before, after);

  assert.ok(impact.delta > 0);
  assert.ok(impact.improved.some((finding) => finding.code === 'summary.present'));
  assert.deepEqual(impact.regressed, []);
  assert.deepEqual(before, beforeSnapshot);
  assert.deepEqual(after, afterSnapshot);
});

test('shows regressions when previously passing checks are removed', () => {
  const complete = createResume(
    'Senior software engineer with experience building reliable web platforms and leading cross-functional delivery teams.',
  );
  const impact = previewAtsPointsImpact(complete, createResume(''));

  assert.ok(impact.delta < 0);
  assert.ok(impact.regressed.some((finding) => finding.code === 'summary.present'));
});

test('returns no impact for equivalent resume content', () => {
  const source = createResume(
    'Senior software engineer with experience building reliable web platforms and leading cross-functional delivery teams.',
  );
  const impact = previewAtsPointsImpact(source, structuredClone(source));

  assert.equal(impact.delta, 0);
  assert.deepEqual(impact.improved, []);
  assert.deepEqual(impact.regressed, []);
});
