import type { CareerProfile } from '@/types';
import { buildDemoProfileExtras } from './demo-profile-extras';

export function buildDemoProfile(): CareerProfile {
  return {
    personalDetails: {
      fullName: 'Elena Vance',
      preferredName: 'Elena Vance',
      email: 'elena.vance@example.studio',
      phone: '+41 44 580 19 40',
      location: 'Zurich, Switzerland',
      website: 'https://elenavance.design',
      linkedinUrl: 'https://linkedin.com/in/elenavance-systems',
      githubUrl: 'https://github.com/elenavance',
      portfolioUrl: 'https://elenavance.design/archive',
      links: [
        { id: 'lnk-1', label: 'Portfolio', url: 'https://elenavance.design/archive' },
        { id: 'lnk-2', label: 'GitHub', url: 'https://github.com/elenavance' },
      ],
      photoConfig: {
        assetId: null,
        dataUrl: null,
        alt: 'Elena Vance portrait',
        cropZoom: 1,
        cropX: 0,
        cropY: 0,
      },
      sourceRefs: [
        { sourceType: 'seed', fileName: 'atelier-demo-profile.json', confidence: 1 },
      ],
    },
    headline: 'Staff Design Engineer & Product Systems Architect',
    summary:
      'Staff Design Engineer with 9+ years bridging editorial typography, accessible React component architectures, and high-throughput SaaS workflows. Led multi-brand design systems serving 4.2M monthly active users, cut frontend bundle regressions by 38%, and partnered with product leadership to ship measurable retention gains.',
    workExperience: [
      {
        id: 'exp-1',
        company: 'Helvetia Cloud Systems',
        role: 'Staff Design Engineer',
        location: 'Zurich, Switzerland',
        employmentType: 'Full-time',
        startDate: '2022-04',
        endDate: 'Present',
        isCurrent: true,
        summary:
          'Technical lead for the core workspace UI platform, design token pipeline, and document-editing canvas used by 120+ product engineers.',
        highlights: [
          'Architected a WCAG 2.1 AA component library in React 19 and TypeScript, reducing UI defect tickets by 44% across 14 product squads.',
          'Rebuilt the live document preview engine with virtualized pagination and CSS print sheets, cutting PDF render latency from 2.4s to 480ms.',
          'Established automated visual regression and accessibility gates in CI, maintaining 99.4% Lighthouse accessibility compliance.',
        ],
        technologies: ['TypeScript', 'React', 'Next.js', 'Tailwind CSS', 'Playwright', 'Figma Tokens'],
        metrics: ['44% fewer UI defects', '480ms render latency', '4.2M MAU'],
        sourceRefs: [{ sourceType: 'seed', fileName: 'linkedin-export.zip', confidence: 0.98 }],
      },
      {
        id: 'exp-2',
        company: 'Northlight Publishing',
        role: 'Senior Product Designer & Frontend Engineer',
        location: 'Berlin, Germany',
        employmentType: 'Full-time',
        startDate: '2019-06',
        endDate: '2022-03',
        isCurrent: false,
        summary:
          'Owned the editorial layout studio and long-form authoring workspace for independent print and digital magazines.',
        highlights: [
          'Designed and shipped a dual-mode print/web typography inspector that increased paid studio conversions by 27% YoY.',
          'Built keyboard-first command palettes and accessible drag-free section reordering, improving task completion speed by 31%.',
          'Mentored 6 product engineers on semantic HTML, keyboard focus management, and CSS grid systems.',
        ],
        technologies: ['React', 'TypeScript', 'CSS Grid', 'Node.js', 'PostgreSQL'],
        metrics: ['+27% conversion', '31% faster authoring'],
        sourceRefs: [{ sourceType: 'seed', fileName: 'elena-vance-cv.pdf', confidence: 0.96 }],
      },
      {
        id: 'exp-3',
        company: 'Kestrel Analytics',
        role: 'UI Engineer',
        location: 'Amsterdam, Netherlands',
        employmentType: 'Full-time',
        startDate: '2017-01',
        endDate: '2019-05',
        isCurrent: false,
        summary:
          'Developed high-density financial and operational telemetry dashboards with strict keyboard accessibility and responsive layouts.',
        highlights: [
          'Delivered modular table and filter primitives handling 50k+ rows with sub-50ms interaction latency.',
          'Standardized chart color palettes for color-vision deficiency compliance across 18 enterprise views.',
        ],
        technologies: ['TypeScript', 'React', 'D3.js', 'SCSS', 'Vitest'],
        metrics: ['50k+ rows <50ms', '18 enterprise views'],
        sourceRefs: [{ sourceType: 'seed', fileName: 'elena-vance-cv.pdf', confidence: 0.92 }],
      },
    ],
    education: [
      {
        id: 'edu-1',
        institution: 'ETH Zurich',
        degree: 'M.Sc.',
        fieldOfStudy: 'Computer Science (Human-Computer Interaction)',
        location: 'Zurich, Switzerland',
        startDate: '2014-09',
        endDate: '2016-11',
        gpaOrGrade: '5.6 / 6.0',
        honors: 'With Distinction',
        coursework: ['Interactive Systems', 'Information Visualization', 'Type Systems'],
        sourceRefs: [{ sourceType: 'seed', confidence: 1 }],
      },
      {
        id: 'edu-2',
        institution: 'TU Delft',
        degree: 'B.Sc.',
        fieldOfStudy: 'Industrial Design Engineering',
        location: 'Delft, Netherlands',
        startDate: '2011-09',
        endDate: '2014-07',
        gpaOrGrade: 'Cum Laude',
        honors: 'Cum Laude',
        coursework: ['Editorial Typography', 'Human Factors', 'Web Engineering'],
        sourceRefs: [{ sourceType: 'seed', confidence: 1 }],
      },
    ],
    ...buildDemoProfileExtras(),
  };
}
