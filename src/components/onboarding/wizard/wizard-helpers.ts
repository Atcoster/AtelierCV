export {
  createEmptyAdditionalSection,
  createEmptyCertification,
  createEmptyEducation,
  createEmptyLanguage,
  createEmptyProject,
  createEmptySkill,
  createEmptyVolunteer,
  createEmptyWorkExperience,
} from '../profile-item-helpers';

export const WIZARD_SECTION_KEYS: Record<string, { title: string; subtitle: string }> = {
  personalDetails: {
    title: 'create.wizardPersonalDetailsTitle',
    subtitle: 'create.wizardPersonalDetailsSubtitle',
  },
  headline: {
    title: 'create.wizardHeadlineTitle',
    subtitle: 'create.wizardHeadlineSubtitle',
  },
  summary: {
    title: 'create.wizardSummaryTitle',
    subtitle: 'create.wizardSummarySubtitle',
  },
  workExperience: {
    title: 'create.wizardWorkExperienceTitle',
    subtitle: 'create.wizardWorkExperienceSubtitle',
  },
  education: {
    title: 'create.wizardEducationTitle',
    subtitle: 'create.wizardEducationSubtitle',
  },
  skills: {
    title: 'create.wizardSkillsTitle',
    subtitle: 'create.wizardSkillsSubtitle',
  },
  certifications: {
    title: 'create.wizardCertificationsTitle',
    subtitle: 'create.wizardCertificationsSubtitle',
  },
  languages: {
    title: 'create.wizardLanguagesTitle',
    subtitle: 'create.wizardLanguagesSubtitle',
  },
  projects: {
    title: 'create.wizardProjectsTitle',
    subtitle: 'create.wizardProjectsSubtitle',
  },
  additionalSections: {
    title: 'create.wizardAdditionalSectionsTitle',
    subtitle: 'create.wizardAdditionalSectionsSubtitle',
  },
};
