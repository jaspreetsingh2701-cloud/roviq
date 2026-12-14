import { z } from 'zod';

// Increment this when the persisted resume contract changes incompatibly.
// Analysis runs and resume versions will record this value for reproducibility.
export const RESUME_SCHEMA_VERSION = '1.0' as const;

// Keep contact details separate so the same validated shape can be reused by
// import, editing, and export flows without coupling those features together.
export const resumeBasicsSchema = z.object({
  name: z.string().default(''),
  email: z.string().default(''),
  phone: z.string().default(''),
  location: z.string().default(''),
  links: z.array(z.string()).default([]),
});

// This is the shared boundary contract between the web app, API, and future
// parsing/evaluation packages. Defaults allow partially completed resumes;
// detailed section models will be tightened as the parser and builder are built.
export const resumeSchema = z.object({
  schemaVersion: z.literal(RESUME_SCHEMA_VERSION),
  basics: resumeBasicsSchema,
  summary: z.string().default(''),
  skills: z.array(z.string()).default([]),
  experience: z.array(z.record(z.string(), z.unknown())).default([]),
  education: z.array(z.record(z.string(), z.unknown())).default([]),
  certifications: z.array(z.record(z.string(), z.unknown())).default([]),
  projects: z.array(z.record(z.string(), z.unknown())).default([]),
  customSections: z.array(z.record(z.string(), z.unknown())).default([]),
});

export type Resume = z.infer<typeof resumeSchema>;
export type ResumeBasics = z.infer<typeof resumeBasicsSchema>;

export { normalizeResume } from './normalizer.js';
export type {
  NormalizedFieldConfidence,
  ResumeNormalizationBlock,
  ResumeNormalizationInput,
  ResumeNormalizationResult,
} from './normalizer.js';
