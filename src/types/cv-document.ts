import { z } from 'zod';
import { CVDesignConfigSchema, type CVDesignConfig } from './cv-design';
import { CareerProfileSchema, type CareerProfile } from './profile';

export const ATS_DISCLAIMER =
  'Estimated ATS Compatibility Assessment — not an employer ATS score' as const;

export const ATSCheckItemSchema = z.object({
  id: z.string(),
  category: z.enum([
    'keywords',
    'structure',
    'readability',
    'completeness',
    'formatting',
    'impact',
    'style',
    'brevity',
  ]),
  tier: z.enum(['ats', 'content']).default('ats'),
  status: z.enum(['pass', 'warn', 'fail']),
  label: z.string(),
  detail: z.string(),
  recommendation: z.string().optional(),
  issueSamples: z.array(z.string()).default([]),
});

export type ATSCheckItem = Omit<
  z.infer<typeof ATSCheckItemSchema>,
  'tier' | 'issueSamples'
> & {
  tier?: 'ats' | 'content';
  issueSamples?: string[];
};

export const CVContentMetricsSchema = z.object({
  wordCount: z.number().int().nonnegative(),
  bulletCount: z.number().int().nonnegative(),
  quantifiedBulletPercent: z.number().min(0).max(100),
  avgBulletWords: z.number().nonnegative(),
  clichesFound: z.array(z.string()).default([]),
  repeatedWords: z
    .array(
      z.object({
        word: z.string(),
        count: z.number().int().positive(),
      }),
    )
    .default([]),
  weakVerbsFound: z.array(z.string()).default([]),
  readabilityLabel: z.string().default(''),
  passedChecks: z.number().int().nonnegative(),
  totalChecks: z.number().int().nonnegative(),
});

export type CVContentMetrics = z.infer<typeof CVContentMetricsSchema>;

export const ATSReportSchema = z.object({
  score: z.number().int().min(0).max(100),
  disclaimer: z
    .literal(ATS_DISCLAIMER)
    .default(ATS_DISCLAIMER),
  matchedKeywords: z.array(z.string()).default([]),
  missingKeywords: z.array(z.string()).default([]),
  keywordCoveragePercent: z.number().min(0).max(100).default(0),
  checks: z.array(ATSCheckItemSchema).default([]),
  contentMetrics: CVContentMetricsSchema.optional(),
  summary: z.string().default(''),
  evaluatedAt: z.string(),
});

export type ATSReport = Omit<
  z.infer<typeof ATSReportSchema>,
  'checks'
> & {
  checks: ATSCheckItem[];
};

export const CVDocumentSchema = z.object({
  id: z.string(),
  userId: z.string(),
  profileId: z.string().nullable().optional(),
  title: z.string(),
  targetRole: z.string().default(''),
  targetCompany: z.string().default(''),
  templateId: z.string(),
  profileSnapshot: CareerProfileSchema,
  designConfig: CVDesignConfigSchema,
  atsReport: ATSReportSchema.nullable().default(null),
  jobAnalysisId: z.string().nullable().default(null),
  isDemo: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CVDocument = Omit<
  z.infer<typeof CVDocumentSchema>,
  'profileSnapshot' | 'designConfig' | 'atsReport'
> & {
  profileSnapshot: CareerProfile;
  designConfig: CVDesignConfig;
  atsReport: ATSReport | null;
};

export const CVVersionSchema = z.object({
  id: z.string(),
  cvId: z.string(),
  userId: z.string(),
  versionNumber: z.number().int().min(1),
  label: z.string(),
  profileSnapshot: CareerProfileSchema,
  designConfig: CVDesignConfigSchema,
  createdAt: z.string(),
});

export type CVVersion = Omit<
  z.infer<typeof CVVersionSchema>,
  'profileSnapshot' | 'designConfig'
> & {
  profileSnapshot: CareerProfile;
  designConfig: CVDesignConfig;
};
