import type {
  ATSCheckItem,
  CareerProfile,
  JobAnalysis,
  ProfileDiagnostic,
} from '@/types';
import type { AppLocale } from '@/lib/i18n/locales';

/** Shared tone options supported across Career Tools AI engines. */
export type CareerToolTone = 'balanced' | 'executive' | 'direct';

/** Narrative perspective options for professional bio generation. */
export type BioPerspective = 'third' | 'first';

/** Supported scenarios for Tool 6 Commercial Outreach & Negotiation Kit. */
export type OutreachScenario = 'recruiter-outreach' | 'interview-followup' | 'offer-negotiation';

export interface LinkedInHeadlineItem {
  label: string;
  text: string;
  charCount: number;
  maxChars: 220;
  overLimit: boolean;
}

export interface LinkedInAboutItem {
  label: string;
  text: string;
  charCount: number;
  maxChars: 2600;
  seeMoreCut: 265;
  overLimit: boolean;
}

export interface LinkedInAuditCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface LinkedInOptimizationResult {
  headlines: LinkedInHeadlineItem[];
  aboutVariations: LinkedInAboutItem[];
  featuredSkills: string[];
  profileAudit: { score: number; checks: LinkedInAuditCheck[] };
  keywordCoverage: { matched: string[]; suggested: string[] };
  factualWarnings: string[];
  mode: 'llm' | 'deterministic-fallback';
}

export interface BioMetric {
  words: number;
  chars: number;
  readSeconds: number;
}

export interface ProfessionalBioResult {
  shortBio: string;
  mediumBio: string;
  speakerBio: string;
  elevatorPitch?: string;
  metrics: {
    shortBio: BioMetric;
    mediumBio: BioMetric;
    speakerBio: BioMetric;
    elevatorPitch?: BioMetric;
  };
  factualWarnings: string[];
  mode: 'llm' | 'deterministic-fallback';
}

export interface SkillsGapTierStats {
  verified: number;
  partial: number;
  missing: number;
  total: number;
}

export interface SkillsGapEvidenceItem {
  skill: string;
  tier: 'must-have' | 'nice-to-have';
  status: 'verified' | 'partial' | 'missing';
  evidenceSource?: string;
}

export interface SkillsGapResult {
  targetRole: string;
  verifiedMatches: string[];
  partialEvidence: string[];
  missingSkills: string[];
  coveragePercent: number;
  weightedScore: number;
  mustHaveStats: SkillsGapTierStats;
  niceToHaveStats: SkillsGapTierStats;
  evidenceItems: SkillsGapEvidenceItem[];
  actionPlan: string[];
}

export interface CategoryBreakdownCounts {
  pass: number;
  warn: number;
  fail: number;
}

export interface CvQualityAuditOptions {
  jobAnalysis?: JobAnalysis | null;
  targetRole?: string;
  locale?: AppLocale;
}

export interface CvQualityAuditResult {
  score: number;
  grade: 'A' | 'B' | 'C' | 'D';
  estimatedPages: number;
  wordCount: number;
  bulletCount: number;
  quantifiedBulletPercent: number;
  avgBulletWords: number;
  clichesFound: string[];
  repeatedWords: Array<{ word: string; count: number }>;
  weakVerbsFound: string[];
  readabilityLabel: string;
  passedChecks: number;
  totalChecks: number;
  checks: ATSCheckItem[];
  categoryBreakdown: Record<string, CategoryBreakdownCounts>;
  diagnostics: ProfileDiagnostic[];
  weakVerbFindings: Array<{ location: string; phrase: string; suggestion: string }>;
  strengths: string[];
  recommendations: string[];
  disclaimer: string;
  matchedKeywords: string[];
  missingKeywords: string[];
  keywordCoveragePercent: number;
}

export interface InterviewQuestionItem {
  id: string;
  category: 'technical' | 'behavioral' | 'company-specific';
  difficulty: 'core' | 'deep' | 'trap';
  question: string;
  whyAsked: string;
  starOutline: { situation: string; task: string; action: string; result: string };
  keyMetricsToMention: string[];
  groundedInRole: string;
}

export interface InterviewPrepResult {
  questions: InterviewQuestionItem[];
  questionsToAskInterviewer?: string[];
  gapDefenseTips?: string[];
  factualWarnings?: string[];
  mode: 'llm' | 'deterministic-fallback';
}

export interface OutreachKitInput {
  profile: CareerProfile;
  scenario: OutreachScenario;
  companyName?: string;
  targetRole?: string;
  recipientName?: string;
  currentOffer?: string;
  targetComp?: string;
  contextNotes?: string;
  tone?: CareerToolTone;
  locale?: AppLocale;
  userId?: string;
}

export interface OutreachKitResult {
  scenario: OutreachScenario;
  subjectLine: string;
  primaryMessage: { text: string; charCount: number; wordCount: number };
  shortNote: { text: string; charCount: number; maxChars: 300; overLimit: boolean };
  talkingPoints: string[];
  negotiationLevers?: string[];
  disclaimer: string;
  factualWarnings: string[];
  mode: 'llm' | 'deterministic-fallback';
}
