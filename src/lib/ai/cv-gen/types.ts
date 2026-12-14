import { z } from 'zod';
import type { AppLocale } from '@/lib/i18n';
import type {
  CareerProfile,
  CompanyIntelligence,
  CVDesignConfig,
  DesignRecommendation,
  JobAnalysis,
  PaperFormat,
} from '@/types';

export type CVGenerationStyle =
  | 'professional'
  | 'modern'
  | 'executive'
  | 'creative'
  | 'minimalist';

export interface GenerateTailoredCVInput {
  profile: CareerProfile;
  jobAnalysis?: JobAnalysis | null;
  companyIntel?: CompanyIntelligence | null;
  designRecommendation?: DesignRecommendation | null;
  templateId?: string;
  customDesignConfig?: CVDesignConfig | null;
  preserveCustomDesign?: boolean;
  documentLocale?: AppLocale;
  style?: CVGenerationStyle;
  title?: string;
  useCompanyDesign?: boolean;
  defaultPaperSize?: PaperFormat;
}

export interface GeneratedCVPayload {
  title: string;
  targetRole: string;
  targetCompany: string;
  templateId: string;
  profileSnapshot: CareerProfile;
  designConfig: CVDesignConfig;
  factualWarnings: string[];
}

export interface SmartGeneratedCVPayload extends GeneratedCVPayload {
  mode: 'llm' | 'deterministic-fallback';
  providerUsed: string;
}

export const STYLE_TO_TEMPLATE: Record<CVGenerationStyle, string> = {
  professional: 'editorial-classic',
  modern: 'modern-split',
  executive: 'executive-slate',
  creative: 'creative-atelier',
  minimalist: 'minimal-letterpress',
};

export const SmartTailoredLlmOutputSchema = z.object({
  headline: z.string().trim().min(2).max(180).optional(),
  summary: z.string().trim().min(20).max(1200),
  experienceHighlights: z
    .array(
      z.object({
        id: z.string().max(120),
        highlights: z.array(z.string().trim().min(5).max(320)).max(8),
      }),
    )
    .max(12)
    .optional(),
});

export type SmartTailoredLlmOutput = z.infer<typeof SmartTailoredLlmOutputSchema>;
