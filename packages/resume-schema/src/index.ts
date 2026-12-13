import { z } from 'zod';

export const RESUME_SCHEMA_VERSION = '1.0' as const;

export const resumeBasicsSchema = z.object({
  name: z.string().default(''),
  email: z.string().default(''),
  phone: z.string().default(''),
  location: z.string().default(''),
  links: z.array(z.string()).default([]),
});

export const resumeSchema = z.object({
  schemaVersion: z.literal(RESUME_SCHEMA_VERSION),
  basics: resumeBasicsSchema,
  summary: z.string().default(''),
  skills: z.array(z.string()).default([]),
  experience: z.array(z.record(z.unknown())).default([]),
  education: z.array(z.record(z.unknown())).default([]),
  certifications: z.array(z.record(z.unknown())).default([]),
  projects: z.array(z.record(z.unknown())).default([]),
  customSections: z.array(z.record(z.unknown())).default([]),
});

export type Resume = z.infer<typeof resumeSchema>;
export type ResumeBasics = z.infer<typeof resumeBasicsSchema>;
