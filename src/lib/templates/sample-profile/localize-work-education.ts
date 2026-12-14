import type { CareerProfile } from '@/types';
import type { getDocumentMessages } from '@/lib/i18n/messages/documents';
import { SAMPLE_EDUCATION, SAMPLE_WORK_EXPERIENCE } from './core-sections';

type SampleProfileMessages = ReturnType<typeof getDocumentMessages>['sampleProfile'];

export function localizeSampleWorkExperience(
  sp: SampleProfileMessages,
): CareerProfile['workExperience'] {
  return [
    {
      ...SAMPLE_WORK_EXPERIENCE[0]!,
      role: sp.workExperience.exp1.role,
      location: sp.workExperience.exp1.location,
      employmentType: sp.workExperience.exp1.employmentType,
      summary: sp.workExperience.exp1.summary,
      highlights: [
        sp.workExperience.exp1.highlight1,
        sp.workExperience.exp1.highlight2,
        sp.workExperience.exp1.highlight3,
      ],
      metrics: [
        sp.workExperience.exp1.metric1,
        sp.workExperience.exp1.metric2,
        sp.workExperience.exp1.metric3,
      ],
    },
    {
      ...SAMPLE_WORK_EXPERIENCE[1]!,
      role: sp.workExperience.exp2.role,
      location: sp.workExperience.exp2.location,
      employmentType: sp.workExperience.exp2.employmentType,
      summary: sp.workExperience.exp2.summary,
      highlights: [
        sp.workExperience.exp2.highlight1,
        sp.workExperience.exp2.highlight2,
      ],
      metrics: [
        sp.workExperience.exp2.metric1,
        sp.workExperience.exp2.metric2,
      ],
    },
    {
      ...SAMPLE_WORK_EXPERIENCE[2]!,
      role: sp.workExperience.exp3.role,
      location: sp.workExperience.exp3.location,
      employmentType: sp.workExperience.exp3.employmentType,
      summary: sp.workExperience.exp3.summary,
      highlights: [
        sp.workExperience.exp3.highlight1,
        sp.workExperience.exp3.highlight2,
      ],
      metrics: [
        sp.workExperience.exp3.metric1,
        sp.workExperience.exp3.metric2,
      ],
    },
  ];
}

export function localizeSampleEducation(
  sp: SampleProfileMessages,
): CareerProfile['education'] {
  return [
    {
      ...SAMPLE_EDUCATION[0]!,
      degree: sp.education.edu1.degree,
      fieldOfStudy: sp.education.edu1.fieldOfStudy,
      location: sp.education.edu1.location,
      honors: sp.education.edu1.honors,
      coursework: [
        sp.education.edu1.coursework1,
        sp.education.edu1.coursework2,
        sp.education.edu1.coursework3,
      ],
    },
    {
      ...SAMPLE_EDUCATION[1]!,
      degree: sp.education.edu2.degree,
      fieldOfStudy: sp.education.edu2.fieldOfStudy,
      location: sp.education.edu2.location,
      honors: sp.education.edu2.honors,
      coursework: [
        sp.education.edu2.coursework1,
        sp.education.edu2.coursework2,
        sp.education.edu2.coursework3,
      ],
    },
  ];
}
