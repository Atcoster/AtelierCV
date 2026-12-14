import type { CareerProfile } from '@/types';

export const SAMPLE_SKILLS: CareerProfile['skills'] = [
  { id: 'sample-sk-1', name: 'TypeScript', category: 'Engineering', proficiency: 'expert', years: 8, sourceRefs: [] },
  { id: 'sample-sk-2', name: 'React & Next.js', category: 'Engineering', proficiency: 'expert', years: 8, sourceRefs: [] },
  { id: 'sample-sk-3', name: 'Design Systems', category: 'Architecture', proficiency: 'expert', years: 7, sourceRefs: [] },
  { id: 'sample-sk-4', name: 'WCAG 2.1 AA', category: 'Architecture', proficiency: 'expert', years: 7, sourceRefs: [] },
  { id: 'sample-sk-5', name: 'Print Typography', category: 'Design', proficiency: 'expert', years: 9, sourceRefs: [] },
  { id: 'sample-sk-6', name: 'Tailwind CSS', category: 'Engineering', proficiency: 'expert', years: 5, sourceRefs: [] },
  { id: 'sample-sk-7', name: 'Node.js & SQLite', category: 'Engineering', proficiency: 'proficient', years: 6, sourceRefs: [] },
  { id: 'sample-sk-8', name: 'Playwright & Vitest', category: 'Quality', proficiency: 'proficient', years: 5, sourceRefs: [] },
];

export const SAMPLE_CERTIFICATIONS: CareerProfile['certifications'] = [
  {
    id: 'sample-cert-1',
    name: 'IAAP Certified Professional in Accessibility (CPACC)',
    issuer: 'IAAP',
    issueDate: '2023-05',
    expiryDate: '2026-05',
    credentialId: 'CPACC-88412',
    credentialUrl: '',
    sourceRefs: [],
  },
];

export const SAMPLE_LANGUAGES: CareerProfile['languages'] = [
  { id: 'sample-lang-1', language: 'English', proficiency: 'Bilingual', cefrLevel: 'C2', sourceRefs: [] },
  { id: 'sample-lang-2', language: 'German', proficiency: 'Full Professional', cefrLevel: 'C1', sourceRefs: [] },
  { id: 'sample-lang-3', language: 'Dutch', proficiency: 'Professional Working', cefrLevel: 'B2', sourceRefs: [] },
];

export const SAMPLE_PROJECTS: CareerProfile['projects'] = [
  {
    id: 'sample-proj-1',
    name: 'FolioGrid Print Engine',
    role: 'Creator & Maintainer',
    organization: 'Open Source',
    startDate: '2023-02',
    endDate: 'Present',
    url: 'https://github.com/elenavance/foliogrid',
    summary: 'Deterministic A4/Letter CSS pagination utilities for multi-column editorial web documents.',
    highlights: [
      'Adopted by 1,400+ developers with zero runtime dependencies and @page print validation.',
    ],
    technologies: ['TypeScript', 'CSS Paged Media', 'Vitest'],
    sourceRefs: [],
  },
];

export const SAMPLE_VOLUNTEER: CareerProfile['volunteer'] = [
  {
    id: 'sample-vol-1',
    organization: 'Swiss Civic Tech Initiative',
    role: 'Accessibility Advisor',
    cause: 'Digital Inclusion',
    startDate: '2022-01',
    endDate: 'Present',
    summary: 'Quarterly WCAG audits for public-interest municipal web portals.',
    highlights: ['Reduced screen-reader form errors by 70% across 5 civic portals.'],
    sourceRefs: [],
  },
];

export const SAMPLE_RECOMMENDATIONS: CareerProfile['recommendations'] = [
  {
    id: 'sample-rec-1',
    authorName: 'Marcus Lindqvist',
    authorTitle: 'VP of Engineering',
    authorCompany: 'Helvetia Cloud Systems',
    relationship: 'Direct Manager',
    quote:
      'Elena combines the rare eye of an editorial typographer with systems-grade frontend rigor.',
    date: '2024-09',
    sourceRefs: [],
  },
];

export const SAMPLE_ADDITIONAL_SECTIONS: CareerProfile['additionalSections'] = [
  {
    id: 'sample-add-1',
    sectionType: 'speaking',
    title: 'Selected Talks & Publications',
    items: [
      {
        id: 'sample-add-item-1',
        title: 'Print-Grade Precision on the Modern Web',
        subtitle: 'SmashingConf Freiburg',
        date: '2024-09',
        description: 'Keynote on @page rules, tabular numerics, and lossless browser-to-PDF rendering.',
        url: 'https://elenavance.design/talks/print-precision',
      },
    ],
    sourceRefs: [],
  },
];

export const SAMPLE_SOURCES: CareerProfile['sources'] = [
  {
    sourceType: 'seed',
    fileName: 'sample-showcase-persona.json',
    confidence: 1,
  },
];
