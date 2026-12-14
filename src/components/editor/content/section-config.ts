import type { CareerProfile, CVDesignConfig } from '@/types';
import type { AccordionSectionId, SectionMeta } from './types';

export const PHOTO_FRAME_LABEL_KEYS: Record<string, string> = {
  none: 'photoStudio.frameNone',
  circle: 'photoStudio.frameCircle',
  square: 'photoStudio.frameSquare',
  rounded: 'photoStudio.frameRounded',
  'editorial-portrait': 'photoStudio.frameEditorial',
  'compact-headshot': 'photoStudio.frameCompact',
  'arch-bottom': 'photoStudio.frameArch',
};

export const SECTION_SELECTION_MAP: Record<string, AccordionSectionId> = {
  personalDetails: 'personalDetails',
  header: 'personalDetails',
  summary: 'summary',
  workExperience: 'workExperience',
  education: 'education',
  skills: 'skills',
  certifications: 'certifications',
  projects: 'projects',
  languages: 'languages',
  volunteer: 'volunteer',
  recommendations: 'volunteer',
  keyAchievements: 'keyAchievements',
  strengths: 'strengths',
  myTime: 'myTime',
  lifePhilosophy: 'lifePhilosophy',
  interests: 'interests',
  additionalSections: 'customSections',
};

export function resolveAccordionSection(
  selectedSection: string,
  customSections: CVDesignConfig['customSections'],
): AccordionSectionId | null {
  const mapped = SECTION_SELECTION_MAP[selectedSection];
  if (mapped) return mapped;
  const isCustom = customSections.some(
    (c) => c.id === selectedSection || `custom:${c.id}` === selectedSection,
  );
  return isCustom ? 'customSections' : null;
}

export function buildAccordionSections(
  profile: CareerProfile,
  design: CVDesignConfig,
  t: (key: string) => string,
): SectionMeta[] {
  return [
    { id: 'personalDetails', title: t('profile.personalDetails') },
    { id: 'summary', title: t('profile.summary'), canToggleVisibility: true },
    {
      id: 'workExperience',
      title: t('profile.workExperience'),
      count: profile.workExperience.length,
      canToggleVisibility: true,
    },
    {
      id: 'education',
      title: t('profile.education'),
      count: profile.education.length,
      canToggleVisibility: true,
    },
    {
      id: 'skills',
      title: t('profile.skills'),
      count: profile.skills.length,
      canToggleVisibility: true,
    },
    {
      id: 'projects',
      title: t('profile.projects'),
      count: profile.projects.length,
      canToggleVisibility: true,
    },
    {
      id: 'certifications',
      title: t('profile.certifications'),
      count: profile.certifications.length,
      canToggleVisibility: true,
    },
    {
      id: 'languages',
      title: t('profile.languages'),
      count: profile.languages.length,
      canToggleVisibility: true,
    },
    {
      id: 'volunteer',
      title: `${t('profile.volunteer')} & ${t('profile.recommendations')}`,
      count: profile.volunteer.length + profile.recommendations.length,
      canToggleVisibility: true,
    },
    {
      id: 'keyAchievements',
      title: t('editor.keyAchievementsTitle'),
      count: (profile.keyAchievements ?? []).length,
      canToggleVisibility: true,
    },
    {
      id: 'strengths',
      title: t('editor.strengthsTitle'),
      count: (profile.strengths ?? []).length,
      canToggleVisibility: true,
    },
    {
      id: 'myTime',
      title: t('editor.myTimeTitle'),
      count: (profile.myTime ?? []).length,
      canToggleVisibility: true,
    },
    {
      id: 'lifePhilosophy',
      title: t('editor.lifePhilosophyTitle'),
      count: (profile.lifePhilosophy?.quote ?? '').trim() ? 1 : 0,
      canToggleVisibility: true,
    },
    {
      id: 'interests',
      title: t('editor.interestsTitle'),
      count: (profile.interests ?? []).length,
      canToggleVisibility: true,
    },
    {
      id: 'customSections',
      title: t('profile.additionalSections'),
      count: profile.additionalSections.length + design.customSections.length,
    },
  ];
}
