import assert from 'node:assert/strict';
import test from 'node:test';
import JSZip from 'jszip';
import mammoth from 'mammoth';
import { createResumeDocx } from '../src/resume-docx-export.js';

const sample = {
  basics: {
    name: 'Avery Example',
    email: 'avery@example.com',
    phone: '+1 555 0100',
    location: 'Remote',
    links: ['https://example.com'],
  },
  summary: 'Product engineer focused on accessible web applications.',
  skills: ['TypeScript', 'React', 'Accessibility'],
  experience: [{ role: 'Senior Engineer', company: 'Example Co', startDate: '2022', endDate: 'Present', description: 'Led a platform migration.' }],
  education: [{ degree: 'BSc Computer Science', institution: 'Example University' }],
  certifications: [{ name: 'Cloud Certificate', issuer: 'Example Org' }],
  projects: [{ name: 'Resume Platform', technologies: ['Next.js', 'PostgreSQL'] }],
  customSections: [{ title: 'Community', content: 'Mentored early-career developers.' }],
};

test('creates a readable DOCX package and preserves populated resume content', async () => {
  const bytes = await createResumeDocx(sample);
  const zip = await JSZip.loadAsync(bytes);
  const document = await zip.file('word/document.xml')?.async('string');
  const styles = await zip.file('word/styles.xml')?.async('string');

  assert.ok(document);
  assert.ok(styles);
  for (const text of [
    'Avery Example',
    'avery@example.com',
    'Product engineer focused on accessible web applications.',
    'TypeScript',
    'Led a platform migration.',
    'Example University',
    'Cloud Certificate',
    'Resume Platform',
    'Mentored early-career developers.',
  ]) {
    assert.ok(document.includes(text), `Expected exported document to include "${text}"`);
  }
  assert.match(styles, /ResumeName/);

  const roundTrip = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
  assert.match(roundTrip.value, /Avery Example/);
  assert.match(roundTrip.value, /Led a platform migration/);
  assert.match(roundTrip.value, /Mentored early-career developers/);
});

test('escapes XML-sensitive characters and supports the available template variants', async () => {
  const resume = { ...sample, basics: { ...sample.basics, name: 'Avery & Example <Test>' } };
  const bytes = await createResumeDocx(resume, 'modern');
  const zip = await JSZip.loadAsync(bytes);
  const document = await zip.file('word/document.xml')?.async('string');
  const styles = await zip.file('word/styles.xml')?.async('string');

  assert.ok(document?.includes('Avery &amp; Example &lt;Test&gt;'));
  assert.match(styles ?? '', /4338CA/);
});
