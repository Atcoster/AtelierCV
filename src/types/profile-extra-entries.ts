import { z } from 'zod';
import { SourceRefSchema } from './common';

export const VolunteerItemSchema = z.object({
  id: z.string(),
  organization: z.string(),
  role: z.string(),
  cause: z.string().default(''),
  startDate: z.string().default(''),
  endDate: z.string().default(''),
  summary: z.string().default(''),
  highlights: z.array(z.string()).default([]),
  sourceRefs: z.array(SourceRefSchema).default([]),
});

export type VolunteerItem = z.infer<typeof VolunteerItemSchema>;

export const RecommendationItemSchema = z.object({
  id: z.string(),
  authorName: z.string(),
  authorTitle: z.string().default(''),
  authorCompany: z.string().default(''),
  relationship: z.string().default(''),
  quote: z.string(),
  date: z.string().default(''),
  sourceRefs: z.array(SourceRefSchema).default([]),
});

export type RecommendationItem = z.infer<typeof RecommendationItemSchema>;

export const AdditionalSectionItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string().default(''),
  date: z.string().default(''),
  description: z.string().default(''),
  url: z.string().default(''),
});

export const AdditionalSectionSchema = z.object({
  id: z.string(),
  sectionType: z
    .enum(['publications', 'awards', 'patents', 'speaking', 'memberships', 'custom'])
    .default('custom'),
  title: z.string(),
  items: z.array(AdditionalSectionItemSchema).default([]),
  sourceRefs: z.array(SourceRefSchema).default([]),
});

export type AdditionalSection = z.infer<typeof AdditionalSectionSchema>;

export const KeyAchievementItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  metric: z.string().default(''),
  description: z.string().default(''),
  icon: z
    .enum(['trophy', 'target', 'zap', 'trending', 'award', 'star'])
    .default('trophy'),
  sourceRefs: z.array(SourceRefSchema).default([]),
});

export type KeyAchievementItem = z.infer<typeof KeyAchievementItemSchema>;

export const StrengthItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().default(''),
  icon: z
    .enum(['compass', 'layers', 'users', 'sparkles', 'shield', 'flame'])
    .default('sparkles'),
  sourceRefs: z.array(SourceRefSchema).default([]),
});

export type StrengthItem = z.infer<typeof StrengthItemSchema>;

export const MyTimeSliceSchema = z.object({
  id: z.string(),
  label: z.string(),
  percentage: z.number().min(1).max(100),
  color: z.string().default(''),
});

export type MyTimeSlice = z.infer<typeof MyTimeSliceSchema>;

export const LifePhilosophySchema = z.object({
  quote: z.string().max(500).default(''),
  author: z.string().max(120).default(''),
});

export type LifePhilosophy = z.infer<typeof LifePhilosophySchema>;

export const InterestItemSchema = z.object({
  id: z.string(),
  label: z.string(),
});

export type InterestItem = z.infer<typeof InterestItemSchema>;

export const UnassignedTargetSchema = z.enum([
  'workExperience',
  'projects',
  'education',
  'skills',
  'languages',
  'summary',
  'additionalSections',
]);
export type UnassignedTarget = z.infer<typeof UnassignedTargetSchema>;

export const UnassignedImportItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  sourceHint: z.string().default(''),
  suggestedTarget: UnassignedTargetSchema.default('additionalSections'),
  reason: z.string().default(''),
});
export type UnassignedImportItem = z.infer<typeof UnassignedImportItemSchema>;
