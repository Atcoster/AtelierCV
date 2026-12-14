import { getLocalizedSectionTitle, type AppLocale } from '@/lib/i18n';
import type { CVDesignConfig, LayoutBlueprint } from '@/types';

export const BLUEPRINT_OPTIONS: Array<{ value: LayoutBlueprint; label: string }> = [
  { value: 'single-column', label: 'Single Column (Classic)' },
  { value: 'two-column-left', label: 'Two Column — Left Sidebar' },
  { value: 'two-column-right', label: 'Two Column — Right Sidebar' },
  { value: 'executive-split', label: 'Executive Split' },
  { value: 'editorial-grid', label: 'Editorial Grid' },
  { value: 'compact-atlas', label: 'Compact Atlas' },
  { value: 'timeline-folio', label: 'Timeline Folio' },
  { value: 'minimal-letterpress', label: 'Minimal Letterpress' },
];

export const ALL_STANDARD_SECTION_KEYS = [
  'summary',
  'workExperience',
  'projects',
  'skills',
  'education',
  'certifications',
  'languages',
  'volunteer',
  'recommendations',
  'additionalSections',
  'keyAchievements',
  'strengths',
  'myTime',
  'lifePhilosophy',
  'interests',
] as const;

export const SECTION_LABELS: Record<string, string> = {
  summary: 'Professional Summary',
  workExperience: 'Work Experience',
  education: 'Education',
  skills: 'Skills',
  projects: 'Projects',
  certifications: 'Certifications',
  languages: 'Languages',
  volunteer: 'Volunteer Work',
  recommendations: 'Recommendations',
  additionalSections: 'Additional Sections',
  keyAchievements: 'Key Achievements',
  strengths: 'Strengths',
  myTime: 'My Time',
  lifePhilosophy: 'Life Philosophy',
  interests: 'Interests',
};

export function getSectionLabel(
  key: string,
  design?: CVDesignConfig,
  locale: AppLocale = 'en',
): string {
  const custom = design?.customSections.find(
    (s) => s.id === key || `custom:${s.id}` === key,
  );
  if (custom) return custom.title || key;
  if (SECTION_LABELS[key]) {
    return getLocalizedSectionTitle(key, locale) || SECTION_LABELS[key]!;
  }
  return key;
}

export function createClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
