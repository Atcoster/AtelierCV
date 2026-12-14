import type {
  AdditionalSection,
  CertificationItem,
  EducationItem,
  LanguageItem,
  ProjectItem,
  SkillItem,
  VolunteerItem,
  WorkExperienceItem,
} from '@/types';
import { createClientId } from './types';

export function updateById<T extends { id: string }>(
  items: T[],
  id: string,
  patch: Partial<T>,
): T[] {
  return items.map((item) => (item.id === id ? { ...item, ...patch } : item));
}

export function removeById<T extends { id: string }>(items: T[], id: string): T[] {
  return items.filter((item) => item.id !== id);
}

export function createEmptyWorkExperience(): WorkExperienceItem {
  return {
    id: createClientId(),
    company: '',
    role: '',
    location: '',
    workMode: '',
    employmentType: 'Full-time',
    startDate: '',
    endDate: '',
    isCurrent: false,
    summary: '',
    highlights: [''],
    technologies: [],
    metrics: [],
    sourceRefs: [{ sourceType: 'manual' }],
  };
}

export function createEmptyEducation(): EducationItem {
  return {
    id: createClientId(),
    institution: '',
    degree: '',
    fieldOfStudy: '',
    location: '',
    startDate: '',
    endDate: '',
    gpaOrGrade: '',
    honors: '',
    coursework: [],
    sourceRefs: [{ sourceType: 'manual' }],
  };
}

export function createEmptySkill(): SkillItem {
  return {
    id: createClientId(),
    name: '',
    category: 'Core',
    proficiency: 'proficient',
    sourceRefs: [{ sourceType: 'manual' }],
  };
}

export function createEmptyCertification(): CertificationItem {
  return {
    id: createClientId(),
    name: '',
    issuer: '',
    issueDate: '',
    expiryDate: '',
    credentialId: '',
    credentialUrl: '',
    sourceRefs: [{ sourceType: 'manual' }],
  };
}

export function createEmptyLanguage(): LanguageItem {
  return {
    id: createClientId(),
    language: '',
    proficiency: 'Full Professional',
    cefrLevel: '',
    sourceRefs: [{ sourceType: 'manual' }],
  };
}

export function createEmptyProject(): ProjectItem {
  return {
    id: createClientId(),
    name: '',
    role: '',
    organization: '',
    startDate: '',
    endDate: '',
    url: '',
    summary: '',
    highlights: [],
    technologies: [],
    sourceRefs: [{ sourceType: 'manual' }],
  };
}

export function createEmptyVolunteer(): VolunteerItem {
  return {
    id: createClientId(),
    organization: '',
    role: '',
    cause: '',
    startDate: '',
    endDate: '',
    summary: '',
    highlights: [],
    sourceRefs: [{ sourceType: 'manual' }],
  };
}

export function createEmptyAdditionalSection(defaultTitle: string): AdditionalSection {
  return {
    id: createClientId(),
    sectionType: 'awards',
    title: defaultTitle,
    items: [
      {
        id: createClientId(),
        title: '',
        subtitle: '',
        date: '',
        description: '',
        url: '',
      },
    ],
    sourceRefs: [{ sourceType: 'manual' }],
  };
}
