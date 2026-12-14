import type {
  AdditionalSection,
  CertificationItem,
  EducationItem,
  LanguageItem,
  ProjectItem,
  RecommendationItem,
  SkillItem,
  VolunteerItem,
  WorkExperienceItem,
} from '@/types';
import { newItemId } from '@/components/dashboard/formatters';

export function createBlankWorkExperience(): WorkExperienceItem {
  return {
    id: newItemId('exp'),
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
    sourceRefs: [{ sourceType: 'manual', confidence: 1 }],
  };
}

export function createBlankEducation(): EducationItem {
  return {
    id: newItemId('edu'),
    institution: '',
    degree: '',
    fieldOfStudy: '',
    location: '',
    startDate: '',
    endDate: '',
    gpaOrGrade: '',
    honors: '',
    coursework: [],
    sourceRefs: [{ sourceType: 'manual', confidence: 1 }],
  };
}

export function createBlankSkill(): SkillItem {
  return {
    id: newItemId('sk'),
    name: '',
    category: 'Core',
    proficiency: 'proficient',
    sourceRefs: [{ sourceType: 'manual', confidence: 1 }],
  };
}

export function createBlankCertification(): CertificationItem {
  return {
    id: newItemId('cert'),
    name: '',
    issuer: '',
    issueDate: '',
    expiryDate: '',
    credentialId: '',
    credentialUrl: '',
    sourceRefs: [],
  };
}

export function createBlankLanguage(): LanguageItem {
  return {
    id: newItemId('lang'),
    language: '',
    proficiency: 'Full Professional',
    cefrLevel: '',
    sourceRefs: [],
  };
}

export function createBlankProject(): ProjectItem {
  return {
    id: newItemId('proj'),
    name: '',
    role: '',
    organization: '',
    startDate: '',
    endDate: '',
    url: '',
    summary: '',
    highlights: [],
    technologies: [],
    sourceRefs: [],
  };
}

export function createBlankVolunteer(): VolunteerItem {
  return {
    id: newItemId('vol'),
    organization: '',
    role: '',
    cause: '',
    startDate: '',
    endDate: '',
    summary: '',
    highlights: [],
    sourceRefs: [],
  };
}

export function createBlankRecommendation(): RecommendationItem {
  return {
    id: newItemId('rec'),
    authorName: '',
    authorTitle: '',
    authorCompany: '',
    relationship: '',
    quote: '',
    date: '',
    sourceRefs: [],
  };
}

export function createBlankAdditionalItem(): AdditionalSection['items'][number] {
  return {
    id: newItemId('add-item'),
    title: '',
    subtitle: '',
    date: '',
    description: '',
    url: '',
  };
}

export function createBlankAdditionalSection(defaultTitle: string): AdditionalSection {
  return {
    id: newItemId('add'),
    sectionType: 'publications',
    title: defaultTitle,
    items: [createBlankAdditionalItem()],
    sourceRefs: [],
  };
}
