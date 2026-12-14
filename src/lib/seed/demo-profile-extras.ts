import type { CareerProfile } from '@/types';

export type DemoProfileExtras = Pick<
  CareerProfile,
  | 'skills'
  | 'certifications'
  | 'languages'
  | 'projects'
  | 'volunteer'
  | 'recommendations'
  | 'additionalSections'
  | 'diagnostics'
  | 'sources'
>;

export function buildDemoProfileExtras(): DemoProfileExtras {
  return {
    skills: [
      { id: 'sk-1', name: 'TypeScript', category: 'Engineering', proficiency: 'expert', years: 8, sourceRefs: [] },
      { id: 'sk-2', name: 'React & Next.js', category: 'Engineering', proficiency: 'expert', years: 8, sourceRefs: [] },
      { id: 'sk-3', name: 'Design Systems', category: 'Architecture', proficiency: 'expert', years: 7, sourceRefs: [] },
      { id: 'sk-4', name: 'WCAG 2.1 AA Accessibility', category: 'Architecture', proficiency: 'expert', years: 7, sourceRefs: [] },
      { id: 'sk-5', name: 'Editorial Typography & Print CSS', category: 'Design', proficiency: 'expert', years: 9, sourceRefs: [] },
      { id: 'sk-6', name: 'Tailwind CSS', category: 'Engineering', proficiency: 'expert', years: 5, sourceRefs: [] },
      { id: 'sk-7', name: 'Node.js & SQLite / PostgreSQL', category: 'Engineering', proficiency: 'proficient', years: 6, sourceRefs: [] },
      { id: 'sk-8', name: 'Playwright & Vitest', category: 'Quality', proficiency: 'proficient', years: 5, sourceRefs: [] },
      { id: 'sk-9', name: 'Figma Token Pipelines', category: 'Design', proficiency: 'expert', years: 6, sourceRefs: [] },
      { id: 'sk-10', name: 'Performance Profiling', category: 'Engineering', proficiency: 'proficient', years: 6, sourceRefs: [] },
    ],
    certifications: [
      {
        id: 'cert-1',
        name: 'IAAP Certified Professional in Accessibility Core Competencies (CPACC)',
        issuer: 'IAAP',
        issueDate: '2023-05',
        expiryDate: '2026-05',
        credentialId: 'CPACC-88412',
        credentialUrl: '',
        sourceRefs: [],
      },
      {
        id: 'cert-2',
        name: 'Web Performance Optimization Specialist',
        issuer: 'Frontend Masters Guild',
        issueDate: '2021-11',
        expiryDate: '',
        credentialId: 'FMWP-2021-94',
        credentialUrl: '',
        sourceRefs: [],
      },
    ],
    languages: [
      { id: 'lang-1', language: 'English', proficiency: 'Bilingual', cefrLevel: 'C2', sourceRefs: [] },
      { id: 'lang-2', language: 'German', proficiency: 'Full Professional', cefrLevel: 'C1', sourceRefs: [] },
      { id: 'lang-3', language: 'Dutch', proficiency: 'Professional Working', cefrLevel: 'B2', sourceRefs: [] },
    ],
    projects: [
      {
        id: 'proj-1',
        name: 'FolioGrid Print Engine',
        role: 'Creator & Maintainer',
        organization: 'Open Source',
        startDate: '2023-02',
        endDate: 'Present',
        url: 'https://github.com/elenavance/foliogrid',
        summary: 'Deterministic A4/Letter CSS pagination utilities for multi-column editorial web documents.',
        highlights: [
          'Adopted by 1,400+ developers with zero runtime dependencies and full @page print rule validation.',
        ],
        technologies: ['TypeScript', 'CSS Paged Media', 'Vitest'],
        sourceRefs: [],
      },
      {
        id: 'proj-2',
        name: 'ContrastGuard CLI',
        role: 'Co-author',
        organization: 'Open Source',
        startDate: '2021-08',
        endDate: '2023-01',
        url: 'https://github.com/elenavance/contrastguard',
        summary: 'Static token analyzer checking WCAG AA/AAA luminance ratios across light and dark design themes.',
        highlights: [
          'Catches contrast regressions during pull-request builds across Tailwind and CSS custom properties.',
        ],
        technologies: ['Node.js', 'WCAG Color Math'],
        sourceRefs: [],
      },
    ],
    volunteer: [
      {
        id: 'vol-1',
        organization: 'Swiss Civic Tech Initiative',
        role: 'Accessibility Advisor',
        cause: 'Digital Inclusion',
        startDate: '2022-01',
        endDate: 'Present',
        summary: 'Quarterly WCAG audits and design mentorship for public-interest municipal web portals.',
        highlights: ['Audited 5 municipal service forms and reduced screen-reader navigation errors by 70%.'],
        sourceRefs: [],
      },
    ],
    recommendations: [
      {
        id: 'rec-1',
        authorName: 'Marcus Lindqvist',
        authorTitle: 'VP of Engineering',
        authorCompany: 'Helvetia Cloud Systems',
        relationship: 'Direct Manager',
        quote:
          'Elena combines the rare eye of an editorial typographer with systems-grade frontend rigor. She turns ambiguous product ideas into resilient, measurable interfaces.',
        date: '2024-09',
        sourceRefs: [],
      },
    ],
    additionalSections: [
      {
        id: 'add-1',
        sectionType: 'speaking',
        title: 'Selected Talks & Publications',
        items: [
          {
            id: 'add-item-1',
            title: 'Print-Grade Precision on the Modern Web',
            subtitle: 'SmashingConf Freiburg',
            date: '2024-09',
            description: 'Keynote on @page rules, tabular numerics, and lossless browser-to-PDF rendering.',
            url: 'https://elenavance.design/talks/print-precision',
          },
        ],
        sourceRefs: [],
      },
    ],
    diagnostics: [
      {
        id: 'diag-1',
        severity: 'success',
        category: 'impact',
        section: 'workExperience',
        title: 'Strong quantified impact',
        message: 'All recent roles include concrete delivery metrics and measurable business outcomes.',
      },
      {
        id: 'diag-2',
        severity: 'info',
        category: 'completeness',
        section: 'personalDetails',
        title: 'Portrait optional for European roles',
        message: 'Add a studio headshot if targeting regions where portraits are customary, or keep photo disabled for ATS-strict applications.',
      },
    ],
    sources: [
      {
        sourceType: 'seed',
        fileName: 'atelier-demo-profile.json',
        extractedAt: '2026-12-01T09:00:00.000Z',
        confidence: 1,
      },
    ],
  };
}
