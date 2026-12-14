import { z } from 'zod';
import { LayoutBlueprintSchema, PhotoFrameStyleSchema } from './cv';

export const CompanyIntelligenceSchema = z.object({
  companyName: z.string(),
  industry: z.string().default(''),
  stageOrScale: z.string().default(''),
  cultureSignals: z.array(z.string()).default([]),
  valuesAndTraits: z.array(z.string()).default([]),
  toneRecommendation: z.string().default(''),
  interviewFocusAreas: z.array(z.string()).default([]),
  researchConfidence: z.enum(['high', 'medium', 'low']).default('medium'),
  sourceUrl: z.string().nullable().default(null),
  summary: z.string().default(''),
});

export type CompanyIntelligence = z.infer<typeof CompanyIntelligenceSchema>;

export const DesignRecommendationSchema = z.object({
  recommendedTemplateId: z.string(),
  alternativeTemplateIds: z.array(z.string()).default([]),
  recommendedBlueprint: LayoutBlueprintSchema.default('single-column'),
  recommendedPalette: z
    .object({
      primary: z.string(),
      accent: z.string(),
      headings: z.string(),
    })
    .optional(),
  recommendedPhotoFrame: PhotoFrameStyleSchema.default('none'),
  atsStrictness: z.enum(['strict', 'balanced', 'visual']).default('balanced'),
  rationale: z.string(),
  sectionPriorityOrder: z.array(z.string()).default([]),
});

export type DesignRecommendation = z.infer<typeof DesignRecommendationSchema>;

export const JobRequirementItemSchema = z.object({
  label: z.string(),
  importance: z.enum(['must-have', 'preferred', 'bonus']).default('must-have'),
  category: z.enum(['technical', 'domain', 'leadership', 'soft-skill', 'credential']).default('technical'),
  matchedInProfile: z.boolean().optional(),
});

export type JobRequirementItem = z.infer<typeof JobRequirementItemSchema>;

export const AuthenticityAssessmentSchema = z.object({
  score: z.number().int().min(0).max(100),
  riskLevel: z.enum(['low', 'moderate', 'elevated']),
  disclaimer: z.string(),
  greenFlags: z.array(z.string()).default([]),
  redFlags: z.array(z.string()).default([]),
});

export type AuthenticityAssessment = z.infer<typeof AuthenticityAssessmentSchema>;

export const JobAnalysisPayloadSchema = z.object({
  seniority: z.string().default(''),
  department: z.string().default(''),
  workMode: z.string().default(''),
  location: z.string().default(''),
  compensationRange: z.string().default(''),
  coreResponsibilities: z.array(z.string()).default([]),
  mustHaveSkills: z.array(z.string()).default([]),
  niceToHaveSkills: z.array(z.string()).default([]),
  keywords: z.array(z.string()).default([]),
  requirements: z.array(JobRequirementItemSchema).default([]),
  tailoringStrategy: z.string().default(''),
  suggestedSummaryAngle: z.string().default(''),
  authenticity: AuthenticityAssessmentSchema.optional(),
});

export type JobAnalysisPayload = z.infer<typeof JobAnalysisPayloadSchema>;

export const JobAnalysisSchema = z.object({
  id: z.string(),
  userId: z.string(),
  jobTitle: z.string(),
  companyName: z.string(),
  sourceUrl: z.string().nullable().default(null),
  rawDescription: z.string(),
  analysis: JobAnalysisPayloadSchema,
  companyIntel: CompanyIntelligenceSchema.nullable().default(null),
  designRecommendation: DesignRecommendationSchema.nullable().default(null),
  isDemo: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type JobAnalysis = z.infer<typeof JobAnalysisSchema>;
