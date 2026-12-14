import type { CareerProfile, CVDocument, JobAnalysis, JobApplication } from '@/types';
import type { InlineFieldFix, QualityFixResult } from '@/lib/ai/career-tools/quality-fixer/types';

export type {
  BioMetric,
  BioPerspective,
  CareerToolTone,
  CategoryBreakdownCounts,
  CvQualityAuditResult,
  InterviewPrepResult,
  InterviewQuestionItem,
  LinkedInAboutItem,
  LinkedInAuditCheck,
  LinkedInHeadlineItem,
  LinkedInOptimizationResult,
  OutreachKitResult,
  OutreachScenario,
  ProfessionalBioResult,
  SkillsGapEvidenceItem,
  SkillsGapResult,
  SkillsGapTierStats,
} from '@/lib/ai/career-tools/types';

export type {
  AutoFixableCheckId,
  InlineFieldFix,
  QualityFixChange,
  QualityFixResult,
} from '@/lib/ai/career-tools/quality-fixer/types';

export type ToolTabId =
  | 'quality-check'
  | 'linkedin'
  | 'bio'
  | 'skills-gap'
  | 'interview-prep'
  | 'outreach';

export type ToolTone = 'balanced' | 'executive' | 'direct';

export interface ProfileQuickPatch {
  headline?: string;
  summary?: string;
  addSkills?: string[];
}

export interface ProfilePatchResult {
  profileId: string;
  previous: { headline: string; summary: string };
  completenessScore: number;
}

export interface QualityFixApiResponse extends QualityFixResult {
  cvId: string | null;
  profileId: string | null;
  completenessScore?: number;
  syncedProfile?: boolean;
  atsScore?: number;
}

export interface ToolsStudioContext {
  profile: CareerProfile | null;
  activeProfileId: string | null;
  activePersonName: string;
  cvs: CVDocument[];
  analyses: JobAnalysis[];
  applications: JobApplication[];
  profileCompleteness: number;
  profileRevision: number;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  applyProfilePatch: (patch: ProfileQuickPatch) => Promise<ProfilePatchResult | null>;
  applyQualityFix: (payload: {
    cvId?: string;
    jobAnalysisId?: string;
    targetRole?: string;
    locale?: string;
    syncProfile?: boolean;
    checkIds?: 'all-safe' | string[];
    inlineFix?: InlineFieldFix;
  }) => Promise<QualityFixApiResponse | null>;
  addKeyAchievement: (item: { title: string; description: string; metric?: string }) => Promise<boolean>;
  logApplicationOutreach: (appId: string, summary: string) => Promise<boolean>;
  registerJobAnalysis: (analysis: JobAnalysis) => void;
  copyText: (text: string, label: string) => Promise<void>;
}
