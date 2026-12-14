import {
  CareerProfileSchema,
  type CareerProfile,
  type ProfileDiagnostic,
} from '@/types';

export type OnboardingStage = 'source' | 'verify' | 'opportunity';

export type ProfileSourceMode = 'linkedin' | 'upload' | 'existing' | 'scratch';

export interface InitialOpportunityContext {
  applicationId?: string;
  companyName?: string;
  roleTitle?: string;
  jobDescription?: string;
  jobAnalysisId?: string;
  templateId?: string;
}

export type CVStyleVariation =
  | 'professional'
  | 'modern'
  | 'executive'
  | 'creative'
  | 'minimalist';

export interface StyleVariationOption {
  id: CVStyleVariation;
  label: string;
  description: string;
  preferredCategories: string[];
}

export const STYLE_VARIATIONS: StyleVariationOption[] = [
  {
    id: 'professional',
    label: 'Professional',
    description: 'Balanced hierarchy, crisp serif/sans pairing, and clear section rules.',
    preferredCategories: ['editorial', 'executive'],
  },
  {
    id: 'modern',
    label: 'Modern',
    description: 'Structured two-column rhythm with clean geometric sans typography.',
    preferredCategories: ['technical', 'editorial'],
  },
  {
    id: 'executive',
    label: 'Executive',
    description: 'Authoritative masthead, generous breathing room, and leadership focus.',
    preferredCategories: ['executive', 'editorial'],
  },
  {
    id: 'creative',
    label: 'Creative',
    description: 'Distinctive editorial grid and purposeful accent framing for portfolios.',
    preferredCategories: ['creative', 'editorial'],
  },
  {
    id: 'minimalist',
    label: 'Minimalist',
    description: 'Letterpress restraint with maximum whitespace and strict ATS clarity.',
    preferredCategories: ['minimal', 'academic'],
  },
];

export interface WizardSectionMeta {
  id: string;
  title: string;
  subtitle: string;
}

export const WIZARD_SECTIONS: WizardSectionMeta[] = [
  {
    id: 'personalDetails',
    title: 'Personal Details',
    subtitle: 'Your name, contact channels, and location.',
  },
  {
    id: 'headline',
    title: 'Headline',
    subtitle: 'A concise positioning line beneath your name.',
  },
  {
    id: 'summary',
    title: 'Summary',
    subtitle: 'Two to four grounded sentences summarizing your track record.',
  },
  {
    id: 'workExperience',
    title: 'Work Experience',
    subtitle: 'Roles, dates, responsibilities, and measurable outcomes.',
  },
  {
    id: 'education',
    title: 'Education',
    subtitle: 'Degrees, institutions, graduation years, and coursework.',
  },
  {
    id: 'skills',
    title: 'Skills',
    subtitle: 'Core competencies, tools, and proficiency levels.',
  },
  {
    id: 'certifications',
    title: 'Certifications',
    subtitle: 'Verified credentials, licenses, and issuing bodies.',
  },
  {
    id: 'languages',
    title: 'Languages',
    subtitle: 'Spoken and written languages with proficiency tiers.',
  },
  {
    id: 'projects',
    title: 'Projects',
    subtitle: 'Notable initiatives, open-source work, or case studies.',
  },
  {
    id: 'additionalSections',
    title: 'Additional Info',
    subtitle: 'Volunteer roles, publications, awards, or speaking engagements.',
  },
];

export interface ImportReviewMeta {
  sourceLabel: string;
  rawTextLength?: number;
  isLikelyScanned?: boolean;
  mergedWithExisting?: boolean;
  extractionMode?: 'ai-enhanced' | 'smart-local';
  warnings: string[];
  diagnostics: ProfileDiagnostic[];
}

export function createEmptyCareerProfile(): CareerProfile {
  return CareerProfileSchema.parse({});
}

export function createClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function hasSubstantialProfileData(profile: CareerProfile): boolean {
  return Boolean(
    profile.personalDetails.fullName.trim() ||
      profile.headline.trim() ||
      profile.summary.trim() ||
      profile.workExperience.length > 0 ||
      profile.education.length > 0 ||
      profile.skills.length > 0 ||
      profile.projects.length > 0,
  );
}
