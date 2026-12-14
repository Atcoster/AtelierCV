import { z } from 'zod';
import { WorkModeSchema } from '@/types';

const AiWorkExperienceSchema = z.object({
  company: z.string().max(160),
  role: z.string().max(160),
  location: z.string().max(160).default(''),
  workMode: WorkModeSchema.optional().default(''),
  employmentType: z.string().max(60).default('Full-time'),
  startDate: z.string().max(60).default(''),
  endDate: z.string().max(60).default(''),
  isCurrent: z.boolean().default(false),
  summary: z.string().max(4000).default(''),
  highlights: z.array(z.string().max(500)).max(50).default([]),
  technologies: z.array(z.string().max(80)).max(40).default([]),
  metrics: z.array(z.string().max(80)).max(30).default([]),
});

export const AiExtractedProfileSchema = z.object({
  headline: z.string().max(400).default(''),
  summary: z.string().max(6000).default(''),
  location: z.string().max(160).default(''),
  workExperience: z.array(AiWorkExperienceSchema).max(60).default([]),
  education: z
    .array(
      z.object({
        institution: z.string().max(200),
        degree: z.string().max(160).default(''),
        fieldOfStudy: z.string().max(160).default(''),
        location: z.string().max(120).default(''),
        startDate: z.string().max(60).default(''),
        endDate: z.string().max(60).default(''),
        gpaOrGrade: z.string().max(80).default(''),
        honors: z.string().max(160).default(''),
        coursework: z.array(z.string().max(120)).max(20).default([]),
      }),
    )
    .max(20)
    .default([]),
  skills: z
    .array(
      z.object({
        name: z.string().max(80),
        category: z.string().max(60).default('Core'),
      }),
    )
    .max(120)
    .default([]),
  certifications: z
    .array(
      z.object({
        name: z.string().max(200),
        issuer: z.string().max(160).default(''),
        issueDate: z.string().max(60).default(''),
        expiryDate: z.string().max(60).default(''),
        credentialId: z.string().max(120).default(''),
      }),
    )
    .max(30)
    .default([]),
  languages: z
    .array(
      z.object({
        language: z.string().max(60),
        proficiency: z
          .enum([
            'Native',
            'Bilingual',
            'Full Professional',
            'Professional Working',
            'Limited Working',
            'Elementary',
          ])
          .default('Full Professional'),
        cefrLevel: z.string().max(10).optional(),
      }),
    )
    .max(20)
    .default([]),
  projects: z
    .array(
      z.object({
        name: z.string().max(160),
        role: z.string().max(120).default(''),
        organization: z.string().max(120).default(''),
        startDate: z.string().max(60).default(''),
        endDate: z.string().max(60).default(''),
        url: z.string().max(300).default(''),
        summary: z.string().max(1200).default(''),
        highlights: z.array(z.string().max(400)).max(15).default([]),
        technologies: z.array(z.string().max(80)).max(20).default([]),
      }),
    )
    .max(30)
    .default([]),
  volunteer: z
    .array(
      z.object({
        organization: z.string().max(160),
        role: z.string().max(160),
        cause: z.string().max(120).default(''),
        startDate: z.string().max(60).default(''),
        endDate: z.string().max(60).default(''),
        summary: z.string().max(800).default(''),
      }),
    )
    .max(20)
    .default([]),
  interests: z.array(z.string().max(60)).max(30).default([]),
  strengths: z
    .array(
      z.object({
        title: z.string().max(100),
        description: z.string().max(300).default(''),
      }),
    )
    .max(15)
    .default([]),
  keyAchievements: z
    .array(
      z.object({
        title: z.string().max(140),
        metric: z.string().max(60).default(''),
        description: z.string().max(300).default(''),
      }),
    )
    .max(15)
    .default([]),
});

export type AiExtractedProfile = z.infer<typeof AiExtractedProfileSchema>;
