import { jobAnalysesRepo } from '@/lib/db/repositories';

export interface SeededDemoJobs {
  job1Id: string;
  job2Id: string;
}

export function seedDemoJobAnalyses(userId: string): SeededDemoJobs {
  const job1 = jobAnalysesRepo.create(userId, {
    jobTitle: 'Staff Design Engineer, Document Systems',
    companyName: 'Linearis Press',
    sourceUrl: 'https://linearispress.example.com/careers/staff-design-engineer',
    rawDescription:
      'Linearis Press is seeking a Staff Design Engineer to architect our next-generation collaborative publishing studio, design token system, and pixel-accurate PDF export pipeline in TypeScript, React 19, and Next.js.',
    analysis: {
      seniority: 'Staff / Principal',
      department: 'Design Engineering',
      workMode: 'Hybrid (Zurich / Remote EU)',
      location: 'Zurich, Switzerland',
      compensationRange: 'CHF 175,000 - 205,000',
      coreResponsibilities: [
        'Lead architecture of accessible React & TypeScript editor primitives',
        'Own print-to-PDF rendering fidelity and layout typography controls',
        'Partner with product design to evolve multi-theme design tokens',
      ],
      mustHaveSkills: [
        'TypeScript',
        'React',
        'Next.js',
        'Design Systems',
        'WCAG Accessibility',
        'CSS Print / PDF',
      ],
      niceToHaveSkills: ['Playwright', 'Figma Tokens', 'Performance Profiling'],
      keywords: [
        'Design Systems',
        'TypeScript',
        'React 19',
        'Next.js',
        'WCAG 2.1 AA',
        'Editorial Typography',
        'PDF Pipeline',
      ],
      requirements: [
        { label: '7+ years frontend & design systems architecture', importance: 'must-have', category: 'technical', matchedInProfile: true },
        { label: 'Deep typography and print CSS craftsmanship', importance: 'must-have', category: 'domain', matchedInProfile: true },
        { label: 'WCAG AA keyboard and screen-reader rigor', importance: 'must-have', category: 'technical', matchedInProfile: true },
        { label: 'Playwright automated visual QA', importance: 'preferred', category: 'technical', matchedInProfile: true },
      ],
      tailoringStrategy:
        'Lead with Helvetia Cloud PDF latency reduction (2.4s -> 480ms) and Northlight editorial workspace conversion (+27%).',
      suggestedSummaryAngle:
        'Staff Design Engineer specializing in editorial typography systems, React 19 component platforms, and deterministic PDF rendering.',
    },
    companyIntel: {
      companyName: 'Linearis Press',
      industry: 'Digital Publishing & Collaborative Authoring SaaS',
      stageOrScale: 'Series B (~140 employees)',
      cultureSignals: [
        'High craft bar for typography and keyboard-first workflows',
        'Small senior autonomous squads combining design and engineering',
      ],
      valuesAndTraits: ['Typographic clarity', 'Accessibility by default', 'Low-latency tooling'],
      toneRecommendation: 'Editorial, crisp, evidence-led without buzzwords',
      interviewFocusAreas: [
        'Live component architecture critique',
        'Print pagination and font loading edge cases',
        'Design-to-engineering governance',
      ],
      researchConfidence: 'high',
      sourceUrl: 'https://linearispress.example.com',
      summary: 'Product-led European publishing software company prioritizing editorial craft and fast web tooling.',
    },
    designRecommendation: {
      recommendedTemplateId: 'editorial-classic',
      alternativeTemplateIds: ['minimal-letterpress', 'technical-folio'],
      recommendedBlueprint: 'single-column',
      recommendedPalette: {
        primary: '#1B4332',
        accent: '#1B4332',
        headings: '#181613',
      },
      recommendedPhotoFrame: 'none',
      atsStrictness: 'balanced',
      rationale:
        'Editorial Classic highlights typographic hierarchy and quantified engineering impact cleanly on a single archival column.',
      sectionPriorityOrder: [
        'summary',
        'workExperience',
        'projects',
        'skills',
        'education',
        'certifications',
      ],
    },
    isDemo: true,
  });

  const job2 = jobAnalysesRepo.create(userId, {
    jobTitle: 'Principal Frontend Architect, Platform UI',
    companyName: 'Nordic Ledger AG',
    sourceUrl: 'https://nordicledger.example.com/jobs/principal-frontend',
    rawDescription:
      'Nordic Ledger AG builds regulated treasury infrastructure. We need a Principal Frontend Architect to standardize our design system, harden accessibility compliance, and mentor 8 product teams.',
    analysis: {
      seniority: 'Principal',
      department: 'Core Platform',
      workMode: 'Hybrid',
      location: 'Zurich / Basel',
      compensationRange: 'CHF 185,000 - 215,000',
      coreResponsibilities: [
        'Govern cross-product React/TypeScript UI foundation',
        'Ensure WCAG AA compliance across financial tables and workflows',
        'Mentor senior frontend engineers and drive CI performance budgets',
      ],
      mustHaveSkills: ['TypeScript', 'React', 'Design Systems', 'WCAG Accessibility', 'Performance Profiling'],
      niceToHaveSkills: ['Financial UI', 'Playwright', 'CI/CD Governance'],
      keywords: ['Principal Frontend', 'Design Systems', 'TypeScript', 'WCAG 2.1 AA', 'Performance'],
      requirements: [
        { label: 'Multi-team design system governance', importance: 'must-have', category: 'leadership', matchedInProfile: true },
        { label: 'High-density accessible data interfaces', importance: 'must-have', category: 'technical', matchedInProfile: true },
      ],
      tailoringStrategy:
        'Emphasize multi-squad governance at Helvetia Cloud (120+ engineers) and high-density telemetry work at Kestrel Analytics.',
      suggestedSummaryAngle:
        'Principal UI Architect experienced in regulated multi-squad design systems, strict WCAG governance, and sub-50ms data interfaces.',
    },
    companyIntel: {
      companyName: 'Nordic Ledger AG',
      industry: 'Enterprise Fintech & Treasury Infrastructure',
      stageOrScale: 'Growth Enterprise (~450 employees)',
      cultureSignals: ['Structured engineering RFC culture', 'Auditability and reliability'],
      valuesAndTraits: ['Precision', 'Compliance rigor', 'Long-term maintainability'],
      toneRecommendation: 'Executive, structured, compliance-confident',
      interviewFocusAreas: ['Design system versioning', 'Accessibility audits', 'Frontend observability'],
      researchConfidence: 'medium',
      sourceUrl: 'https://nordicledger.example.com',
      summary: 'Regulated European treasury platform scaling unified frontend architecture.',
    },
    designRecommendation: {
      recommendedTemplateId: 'executive-slate',
      alternativeTemplateIds: ['editorial-classic'],
      recommendedBlueprint: 'executive-split',
      recommendedPalette: {
        primary: '#1E293B',
        accent: '#1B4332',
        headings: '#0F172A',
      },
      recommendedPhotoFrame: 'compact-headshot',
      atsStrictness: 'strict',
      rationale:
        'Executive Slate projects institutional authority while keeping skills and leadership metrics immediately scannable.',
      sectionPriorityOrder: [
        'summary',
        'workExperience',
        'skills',
        'certifications',
        'education',
      ],
    },
    isDemo: true,
  });

  return { job1Id: job1.id, job2Id: job2.id };
}
