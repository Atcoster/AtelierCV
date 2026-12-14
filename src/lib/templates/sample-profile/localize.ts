import type { CareerProfile } from '@/types';
import { DEFAULT_LOCALE, type AppLocale } from '@/lib/i18n/locales';
import { getDocumentMessages } from '@/lib/i18n/messages/documents';
import { SAMPLE_DEMO_PROFILE } from './demo-profile';
import {
  localizeSampleEducation,
  localizeSampleWorkExperience,
} from './localize-work-education';

/**
 * Returns a fully localized version of the sample showcase CareerProfile
 * backed by `src/lib/i18n/locales/<locale>/documents.json`.
 */
export function getLocalizedSampleProfile(locale: AppLocale = DEFAULT_LOCALE): CareerProfile {
  if (locale === 'en') {
    return SAMPLE_DEMO_PROFILE;
  }

  const sp = getDocumentMessages(locale).sampleProfile;
  const contacts = getDocumentMessages(locale).cvDocument.contacts;

  return {
    ...SAMPLE_DEMO_PROFILE,
    personalDetails: {
      ...SAMPLE_DEMO_PROFILE.personalDetails,
      fullName: sp.fullName,
      location: sp.location,
      links: [
        { id: 'sample-lnk-1', label: contacts.portfolio, url: 'https://elenavance.design/archive' },
        { id: 'sample-lnk-2', label: contacts.github, url: 'https://github.com/elenavance' },
      ],
      photoConfig: {
        ...SAMPLE_DEMO_PROFILE.personalDetails.photoConfig,
        alt: sp.photoAlt,
      },
    },
    headline: sp.headline,
    summary: sp.summary,
    workExperience: localizeSampleWorkExperience(sp),
    education: localizeSampleEducation(sp),
    skills: [
      { ...SAMPLE_DEMO_PROFILE.skills[0]!, category: sp.skillCategories.engineering },
      { ...SAMPLE_DEMO_PROFILE.skills[1]!, category: sp.skillCategories.engineering },
      {
        ...SAMPLE_DEMO_PROFILE.skills[2]!,
        name: sp.skillNames.designSystems,
        category: sp.skillCategories.architecture,
      },
      { ...SAMPLE_DEMO_PROFILE.skills[3]!, category: sp.skillCategories.architecture },
      {
        ...SAMPLE_DEMO_PROFILE.skills[4]!,
        name: sp.skillNames.printTypography,
        category: sp.skillCategories.design,
      },
      { ...SAMPLE_DEMO_PROFILE.skills[5]!, category: sp.skillCategories.engineering },
      { ...SAMPLE_DEMO_PROFILE.skills[6]!, category: sp.skillCategories.engineering },
      { ...SAMPLE_DEMO_PROFILE.skills[7]!, category: sp.skillCategories.quality },
    ],
    certifications: [
      {
        ...SAMPLE_DEMO_PROFILE.certifications[0]!,
        name: sp.certifications.cert1Name,
      },
    ],
    languages: [
      { ...SAMPLE_DEMO_PROFILE.languages[0]!, language: sp.languages.lang1 },
      { ...SAMPLE_DEMO_PROFILE.languages[1]!, language: sp.languages.lang2 },
      { ...SAMPLE_DEMO_PROFILE.languages[2]!, language: sp.languages.lang3 },
    ],
    projects: [
      {
        ...SAMPLE_DEMO_PROFILE.projects[0]!,
        role: sp.projects.proj1Role,
        organization: sp.projects.proj1Organization,
        summary: sp.projects.proj1Summary,
        highlights: [sp.projects.proj1Highlight1],
      },
    ],
    volunteer: [
      {
        ...SAMPLE_DEMO_PROFILE.volunteer[0]!,
        role: sp.volunteer.vol1Role,
        cause: sp.volunteer.vol1Cause,
        summary: sp.volunteer.vol1Summary,
        highlights: [sp.volunteer.vol1Highlight1],
      },
    ],
    recommendations: [
      {
        ...SAMPLE_DEMO_PROFILE.recommendations[0]!,
        authorTitle: sp.recommendations.rec1AuthorTitle,
        relationship: sp.recommendations.rec1Relationship,
        quote: sp.recommendations.rec1Quote,
      },
    ],
    additionalSections: [
      {
        ...SAMPLE_DEMO_PROFILE.additionalSections[0]!,
        title: sp.additionalSections.add1Title,
        items: [
          {
            ...SAMPLE_DEMO_PROFILE.additionalSections[0]!.items[0]!,
            title: sp.additionalSections.add1Item1Title,
            subtitle: sp.additionalSections.add1Item1Subtitle,
            description: sp.additionalSections.add1Item1Description,
          },
        ],
      },
    ],
  };
}
