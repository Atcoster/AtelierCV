import type {
  CoverLetterTone,
  CustomCoverLetterLayoutStyle,
} from '@/types';
import type { VacancyAnalysisResult } from '@/components/shared/vacancy-input-assistant';
import type { AppLocale } from '@/lib/i18n';

export type LayoutFilterValue = 'all' | 'custom' | CustomCoverLetterLayoutStyle;

export type CoverLettersTab = 'letters' | 'templates';

export interface GenerateLetterFormState {
  cvId: string;
  selectedTemplateId: string;
  selectedAccentOverride: string | null;
  linkedApplicationId: string | null;
  jobAnalysisId: string;
  vacancyAnalysis: VacancyAnalysisResult | null;
  useCompanyDesign: boolean;
  companyName: string;
  roleTitle: string;
  recipientName: string;
  jobDescription: string;
  tone: CoverLetterTone | '';
  length: 'short' | 'standard' | 'detailed';
  documentLocale: AppLocale;
  showAdvanced: boolean;
}
