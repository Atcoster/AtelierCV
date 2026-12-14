import { describe, expect, it } from 'vite-plus/test';
import {
  auditCvQuality,
  generateTailoredCV,
  runEditorAssistant,
  verifyFactualIntegrity,
} from '@/lib/ai';
import { evaluateAtsCompatibility } from '@/lib/ats';
import { analyzeVacancy, assessJobAuthenticity } from '@/lib/intelligence';
import { SAMPLE_DEMO_PROFILE, applyTemplateToDesign } from '@/lib/templates';
import { ATS_DISCLAIMER, CareerProfileSchema, JobAnalysisSchema } from '@/types';

const sampleJob = JobAnalysisSchema.parse({
  id: 'job-test-1',
  userId: 'user-1',
  jobTitle: 'Staff Design Engineer',
  companyName: 'Alpine Editorial Tech',
  sourceUrl: null,
  rawDescription:
    'Seeking a Staff Design Engineer skilled in TypeScript, React, Next.js, Design Systems, Accessibility, and Kubernetes.',
  analysis: {
    seniority: 'Staff',
    department: 'Product Engineering',
    workMode: 'Hybrid',
    location: 'Zurich',
    compensationRange: '',
    coreResponsibilities: ['Architect accessible React component libraries'],
    mustHaveSkills: ['TypeScript', 'React', 'Design Systems', 'Accessibility'],
    niceToHaveSkills: ['Kubernetes', 'GraphQL'],
    keywords: ['Next.js', 'WCAG', 'Tailwind CSS'],
    requirements: [
      {
        label: 'TypeScript and React component systems',
        importance: 'must-have',
        category: 'technical',
      },
      {
        label: 'Accessibility WCAG compliance',
        importance: 'must-have',
        category: 'technical',
      },
      {
        label: 'Kubernetes cluster administration',
        importance: 'preferred',
        category: 'technical',
      },
    ],
    tailoringStrategy: 'Lead with design system impact and WCAG compliance.',
    suggestedSummaryAngle: 'Highlight multi-brand React systems and render speed.',
  },
  companyIntel: null,
  designRecommendation: null,
  isDemo: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

describe('Factual Integrity Guard, AI Engine & ATS Analyzer', () => {
  it('flags unverified metrics, years, skills, and employers while preserving sourceRefs', () => {
    const cleanReport = verifyFactualIntegrity({
      generatedText:
        'Staff Design Engineer at Helvetia Cloud Systems delivering 44% fewer UI defects in 2022 using TypeScript and React.',
      profile: SAMPLE_DEMO_PROFILE,
    });
    expect(cleanReport.isGrounded).toBe(true);
    expect(cleanReport.factualWarnings).toHaveLength(0);
    expect(cleanReport.sourceRefs.length).toBeGreaterThan(0);
    expect(cleanReport.sourceRefs[0]?.sectionHint).toContain('workExperience');

    const unverifiedReport = verifyFactualIntegrity({
      generatedText:
        'Led Kubernetes and PyTorch migration at PhantomSystems Corp in 2010 reducing costs by 99.9%.',
      profile: SAMPLE_DEMO_PROFILE,
    });
    expect(unverifiedReport.isGrounded).toBe(false);
    expect(unverifiedReport.factualWarnings.some((w) => w.includes('99.9%'))).toBe(true);
    expect(unverifiedReport.factualWarnings.some((w) => w.includes('2010'))).toBe(true);
    expect(unverifiedReport.factualWarnings.some((w) => w.includes('Kubernetes'))).toBe(true);
    expect(unverifiedReport.factualWarnings.some((w) => w.includes('PyTorch'))).toBe(true);
    expect(
      unverifiedReport.factualWarnings.some((w) => /PhantomSystems/i.test(w)),
    ).toBe(true);
  });

  it('generates tailored CVs and editor AI suggestions deterministically without mutating the source profile', async () => {
    const snapshotBefore = JSON.stringify(SAMPLE_DEMO_PROFILE);
    const tailored = generateTailoredCV({
      profile: SAMPLE_DEMO_PROFILE,
      jobAnalysis: sampleJob,
      style: 'professional',
      templateId: 'editorial-classic',
    });

    expect(JSON.stringify(SAMPLE_DEMO_PROFILE)).toBe(snapshotBefore);
    expect(tailored.templateId).toBe('editorial-classic');
    expect(tailored.targetRole).toBe('Staff Design Engineer');
    expect(tailored.targetCompany).toBe('Alpine Editorial Tech');
    expect(tailored.profileSnapshot.sources.length).toBeGreaterThan(0);

    const assist = await runEditorAssistant({
      action: 'improve_summary',
      profile: SAMPLE_DEMO_PROFILE,
      jobAnalysis: sampleJob,
      inputText: SAMPLE_DEMO_PROFILE.summary,
    });

    expect(assist.original).toBe(SAMPLE_DEMO_PROFILE.summary);
    expect(assist.suggestions.length).toBeGreaterThan(0);
    expect(assist.evidenceUsed.length).toBeGreaterThan(0);
  });

  it('evaluates ATS compatibility with explicit ATS_DISCLAIMER, keywords, and requirement matrix', () => {
    const design = applyTemplateToDesign('editorial-classic');
    const output = evaluateAtsCompatibility({
      profile: SAMPLE_DEMO_PROFILE,
      designConfig: design,
      jobAnalysis: sampleJob,
    });

    expect(output.report.disclaimer).toBe(ATS_DISCLAIMER);
    expect(output.report.disclaimer).toMatch(/not an employer ATS score/i);
    expect(output.report.matchedKeywords).toEqual(
      expect.arrayContaining(['TypeScript', 'React', 'Next.js']),
    );
    expect(output.report.missingKeywords).toContain('Kubernetes');
    expect(output.report.keywordCoveragePercent).toBeGreaterThan(0);
    expect(output.report.score).toBeGreaterThanOrEqual(20);
    expect(output.report.score).toBeLessThanOrEqual(99);

    const statuses = output.requirementMatrix.map((r) => r.status);
    expect(statuses).toContain('Verified Evidence');
    expect(statuses).toContain('Needs Confirmation');

    // 27-point two-tier structure verification
    expect(output.report.checks).toHaveLength(27);
    expect(output.report.checks.filter((c) => c.tier === 'ats')).toHaveLength(14);
    expect(output.report.checks.filter((c) => c.tier === 'content')).toHaveLength(13);
    expect(output.report.contentMetrics).toBeDefined();
    expect(output.report.contentMetrics?.totalChecks).toBe(27);
    expect(output.report.contentMetrics?.quantifiedBulletPercent).toBe(100);
    expect(output.report.contentMetrics?.clichesFound).toHaveLength(0);
  });

  it('detects clichés, repeated words, weak verbs, pronouns, typos, chronology issues, and indexes extended editorial sections', () => {
    const design = applyTemplateToDesign('editorial-classic');
    const messyProfile = CareerProfileSchema.parse({
      ...SAMPLE_DEMO_PROFILE,
      summary:
        'I am a passionate team player and rockstar with experiance delivering platform platform platform platform solutions.',
      workExperience: [
        {
          id: 'exp-older',
          company: 'Alpha Corp',
          role: 'Engineer',
          startDate: '2018-01',
          endDate: '2020-05',
          isCurrent: false,
          summary: 'Responsible for internal tooling.',
          highlights: [
            'Worked on the the internal dashboard,with my team.',
            'Worked on the the internal dashboard,with my team.',
          ],
          technologies: [],
          metrics: [],
        },
        {
          id: 'exp-newer',
          company: 'Beta Corp',
          role: 'Senior Engineer',
          startDate: '2021-01',
          endDate: '2023-06',
          isCurrent: false,
          summary: 'Proactivo and force de proposition.',
          highlights: ['Helped with release pipelines in managment tools.'],
          technologies: [],
          metrics: [],
        },
      ],
      keyAchievements: [
        {
          id: 'ka-1',
          title: 'Zero-Downtime Terraform Rollout',
          metric: '99.99% uptime',
          description: 'Migrated multi-region clusters.',
          icon: 'trophy',
        },
      ],
      strengths: [
        {
          id: 'st-1',
          title: 'Kubernetes Governance',
          description: 'Policy-as-code security gates.',
          icon: 'shield',
        },
      ],
      lifePhilosophy: {
        quote: 'Simplicity scales reliability.',
        author: 'Internal',
      },
      interests: [{ id: 'int-1', label: 'OpenTelemetry' }],
    });

    const extendedJob = JobAnalysisSchema.parse({
      ...sampleJob,
      analysis: {
        ...sampleJob.analysis,
        mustHaveSkills: ['Terraform', 'Kubernetes'],
        niceToHaveSkills: [],
        keywords: ['OpenTelemetry'],
        requirements: [],
      },
    });

    const output = evaluateAtsCompatibility({
      profile: messyProfile,
      designConfig: design,
      jobAnalysis: extendedJob,
    });

    expect(output.report.checks).toHaveLength(27);
    expect(output.report.matchedKeywords).toEqual(
      expect.arrayContaining(['Terraform', 'Kubernetes', 'OpenTelemetry']),
    );

    const metrics = output.report.contentMetrics!;
    expect(metrics.clichesFound).toEqual(
      expect.arrayContaining(['team player', 'rockstar', 'passionate', 'proactivo', 'force de proposition']),
    );
    expect(metrics.weakVerbsFound).toEqual(
      expect.arrayContaining(['responsible for', 'worked on', 'helped with']),
    );
    expect(metrics.repeatedWords.some((r) => r.word === 'platform' && r.count >= 4)).toBe(true);

    const checkMap = new Map(output.report.checks.map((c) => [c.id, c]));
    expect(checkMap.get('ats-chronology')?.status).toBe('warn');
    expect(checkMap.get('content-first-person-pronouns')?.status).not.toBe('pass');
    expect(checkMap.get('content-duplicate-bullets')?.status).not.toBe('pass');
    expect(checkMap.get('content-spelling')?.status).not.toBe('pass');

    const qualityAudit = auditCvQuality(messyProfile, design);
    expect(qualityAudit.totalChecks).toBe(27);
    expect(qualityAudit.clichesFound.length).toBeGreaterThan(0);
    expect(qualityAudit.weakVerbsFound.length).toBeGreaterThan(0);
    expect(qualityAudit.repeatedWords.length).toBeGreaterThan(0);
  });

  it('assesses job listing authenticity deterministically and attaches it in analyzeVacancy', async () => {
    const strongPosting = [
      'Senior Backend Platform Engineer — Zurich, Switzerland (Hybrid)',
      'Compensation: CHF 145,000 - CHF 175,000 per year plus annual bonus and pension match.',
      'About the Role:',
      'We are hiring a Senior Backend Platform Engineer to join our core infrastructure team in Zurich.',
      'Requirements:',
      '- 5+ years of experience building distributed backend services in TypeScript, Node.js, PostgreSQL, Docker, and Kubernetes.',
      '- Hands-on experience with REST API design, GraphQL gateways, and production Observability.',
      'Responsibilities:',
      '- Architect resilient multi-tenant ingestion pipelines and public developer APIs.',
      '- Lead observability standards and automated reliability testing across four core platform services.',
      '- Partner with product engineering and security teams to reduce p95 API latency by 30%.',
    ].join('\n');

    const strong = assessJobAuthenticity(strongPosting, 'Senior Backend Platform Engineer', 'Helvetia Cloud');
    expect(strong.disclaimer).toBe(
      'Heuristic listing-quality estimate based solely on posting text — not verification of employer intent.',
    );
    expect(strong.riskLevel).toBe('low');
    expect(strong.score).toBeGreaterThanOrEqual(70);
    expect(strong.greenFlags.length).toBeGreaterThanOrEqual(4);
    expect(strong.redFlags).toHaveLength(0);

    const suspiciousPosting = [
      'Seeking a rockstar ninja with synergy to wear many hats in a fast-paced dynamic self-starter startup.',
      'Must have 7+ years of experience for this Junior Engineer role. Other duties as assigned.',
    ].join(' ');

    const suspicious = assessJobAuthenticity(suspiciousPosting, 'Junior Engineer', 'Confidential');
    expect(suspicious.riskLevel).toBe('elevated');
    expect(suspicious.redFlags.length).toBeGreaterThanOrEqual(3);
    expect(suspicious.score).toBeLessThan(45);

    const vacancy = await analyzeVacancy({
      jobTitle: 'Senior Backend Platform Engineer',
      companyName: 'Helvetia Cloud',
      jobDescription: strongPosting,
    });
    expect(vacancy.analysis.authenticity).toBeDefined();
    expect(vacancy.analysis.authenticity?.riskLevel).toBe('low');
    expect(vacancy.analysis.authenticity?.disclaimer).toBe(strong.disclaimer);
  });
});
