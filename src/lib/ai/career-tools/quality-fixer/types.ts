import type { CareerProfile, CVDesignConfig, JobAnalysis } from '@/types';
import type { AppLocale } from '@/lib/i18n/locales';
import type { CvQualityAuditResult } from '../types';

export const AUTO_FIXABLE_CHECK_IDS = [
  'ats-chronology',
  'ats-date-consistency',
  'ats-bullet-usage',
  'content-first-person-pronouns',
  'content-weak-verbs',
  'content-action-verbs',
  'content-cliches',
  'content-repetition',
  'content-duplicate-bullets',
  'content-spelling',
  'content-bullet-length',
  'content-readability',
  'ats-headline',
  'ats-summary-length',
  'content-summary-specificity',
  'ats-font-legibility',
  'ats-layout-safety',
] as const;

export type AutoFixableCheckId = (typeof AUTO_FIXABLE_CHECK_IDS)[number];

export type InlineFieldFix =
  | {
      kind: 'contact';
      phone?: string;
      email?: string;
      location?: string;
      linkedin?: string;
      website?: string;
      github?: string;
    }
  | { kind: 'update-bullet'; workId: string; bulletIndex: number; text: string }
  | { kind: 'add-achievement'; title: string; description: string; metric?: string }
  | { kind: 'add-skills'; skills: string[] }
  | { kind: 'restore'; previousProfile: CareerProfile; previousDesignConfig?: CVDesignConfig };

export interface QualityFixChange {
  checkId: string;
  label: string;
  before: string;
  after: string;
}

export interface QualityFixOptions {
  profile: CareerProfile;
  designConfig?: CVDesignConfig;
  jobAnalysis?: JobAnalysis | null;
  targetRole?: string;
  locale?: AppLocale;
  checkIds?: 'all-safe' | string[];
  inlineFix?: InlineFieldFix;
  userId?: string;
}

export interface QualityFixResult {
  mode: 'deterministic' | 'llm' | 'inline' | 'restored';
  changes: QualityFixChange[];
  beforeScore: number;
  afterScore: number;
  audit: CvQualityAuditResult;
  updatedProfile: CareerProfile;
  updatedDesignConfig: CVDesignConfig;
  previousProfile: CareerProfile;
  previousDesignConfig: CVDesignConfig;
}
