import { describe, expect, it } from 'vite-plus/test';
import JSZip from 'jszip';
import {
  SUPPORTED_LOCALES,
  formatLocalizedCvDate,
  formatLocalizedDateRange,
  getLocalizedCoverLetterDefaults,
  getLocalizedSectionTitle,
  getPresentLabel,
  type AppLocale,
} from '@/lib/i18n';
import { getMessages } from '@/lib/i18n/messages';
import { evaluateAtsCompatibility } from '@/lib/ats';
import {
  JOB_AUTHENTICITY_DISCLAIMER,
  assessJobAuthenticity,
} from '@/lib/intelligence';
import { partitionSectionsForLayout } from '@/components/cv-renderer/renderer-utils';
import { exportCvToDocx, exportCvToTxt } from '@/lib/export';
import { SAMPLE_DEMO_PROFILE, applyTemplateToDesign } from '@/lib/templates';
import { CareerProfileSchema, type CVDocument } from '@/types';

function collectLeafPaths(
  node: unknown,
  prefix = '',
  out: Array<{ path: string; value: unknown }> = [],
): Array<{ path: string; value: unknown }> {
  if (node !== null && typeof node === 'object' && !Array.isArray(node)) {
    for (const [key, val] of Object.entries(node as Record<string, unknown>)) {
      const nextPath = prefix ? `${prefix}.${key}` : key;
      collectLeafPaths(val, nextPath, out);
    }
    return out;
  }
  out.push({ path: prefix, value: node });
  return out;
}

describe('5-Language i18n Parity & Localization Helpers', () => {
  it('maintains 100% recursive key parity and non-empty strings across en, es, nl, de, fr', () => {
    const enLeaves = collectLeafPaths(getMessages('en'));
    const enPaths = enLeaves.map((entry) => entry.path).sort();

    expect(enPaths.length).toBeGreaterThan(100);

    for (const locale of SUPPORTED_LOCALES) {
      const catalog = getMessages(locale);
      const leaves = collectLeafPaths(catalog);
      const paths = leaves.map((entry) => entry.path).sort();

      expect(paths, `Key parity mismatch for locale "${locale}"`).toEqual(enPaths);

      for (const { path, value } of leaves) {
        expect(
          typeof value,
          `Expected string leaf for ${locale}.${path}`,
        ).toBe('string');
        expect(
          (value as string).trim().length,
          `Empty translation string at ${locale}.${path}`,
        ).toBeGreaterThan(0);
      }
    }
  });

  it('localizes section titles, dates, present labels, and cover letter defaults for all 5 locales', () => {
    const expectedPresent: Record<AppLocale, string> = {
      en: 'Present',
      es: 'Actualidad',
      nl: 'Heden',
      de: 'Heute',
      fr: 'Présent',
    };

    const expectedWorkExpTitle: Record<AppLocale, string> = {
      en: 'Work Experience',
      es: 'Experiencia Laboral',
      nl: 'Werkervaring',
      de: 'Berufserfahrung',
      fr: 'Expérience Professionnelle',
    };

    const standardSectionKeys = [
      'summary',
      'workExperience',
      'education',
      'skills',
      'projects',
      'certifications',
      'languages',
      'volunteer',
      'recommendations',
      'additionalSections',
      'keyAchievements',
      'strengths',
      'myTime',
      'lifePhilosophy',
      'interests',
    ];

    for (const locale of SUPPORTED_LOCALES) {
      expect(getPresentLabel(locale)).toBe(expectedPresent[locale]);
      expect(formatLocalizedCvDate('Present', locale)).toBe(expectedPresent[locale]);

      const formattedDate = formatLocalizedCvDate('2024-03', locale);
      expect(formattedDate).toContain('2024');
      expect(formattedDate).not.toBe('2024-03');

      expect(getLocalizedSectionTitle('workExperience', locale)).toBe(
        expectedWorkExpTitle[locale],
      );

      for (const key of standardSectionKeys) {
        const title = getLocalizedSectionTitle(key, locale);
        expect(title.trim().length).toBeGreaterThan(0);
        expect(title).not.toBe(key);
      }

      const defaults = getLocalizedCoverLetterDefaults(locale);
      expect(defaults.recipientTitle.trim().length).toBeGreaterThan(0);
      expect(defaults.salutation.trim().length).toBeGreaterThan(0);
      expect(defaults.signOff.trim().length).toBeGreaterThan(0);
      expect(defaults.rePrefix.trim().length).toBeGreaterThan(0);
      expect(defaults.dateLabel.trim().length).toBeGreaterThan(0);
    }

    // Distinct non-English cover letter salutations & sign-offs
    expect(getLocalizedCoverLetterDefaults('de').signOff).toContain('Grüßen');
    expect(getLocalizedCoverLetterDefaults('fr').salutation).toContain('Madame');
    expect(getLocalizedCoverLetterDefaults('es').rePrefix).toBe('Asunto:');
    expect(getLocalizedCoverLetterDefaults('nl').dateLabel).toBe('Datum');
  });

  it('compacts named-month, ISO, and numeric CV dates into short month + year across locales', () => {
    expect(formatLocalizedCvDate('December 2025', 'en')).toBe('Dec 2025');
    expect(formatLocalizedCvDate('December 2025', 'nl')).toBe('dec 2025');
    expect(formatLocalizedCvDate('december 2025', 'nl')).toBe('dec 2025');
    expect(formatLocalizedCvDate('september 2023', 'nl')).toBe('sep 2023');
    expect(formatLocalizedCvDate('Diciembre 2025', 'es')).toBe('dic 2025');
    expect(formatLocalizedCvDate('12/2025', 'en')).toBe('Dec 2025');
    expect(formatLocalizedCvDate('15 December 2025', 'en')).toBe('Dec 2025');
    expect(formatLocalizedCvDate('2025', 'en')).toBe('2025');
    expect(formatLocalizedDateRange('September 2023', 'December 2025', false, 'nl')).toBe(
      'sep 2023 – dec 2025',
    );
  });
});

describe('Extended Editorial Feature Suite (27-Point Audit, Job Authenticity, Layout & Exports)', () => {
  it('runs the 27-point ATS & Content checker and catches clichés, repetition, weak verbs, typos, and calculates quantification %', () => {
    const profile = CareerProfileSchema.parse({
      ...SAMPLE_DEMO_PROFILE,
      summary:
        'Dynamic team player bringing synergy to the the platform engineering group while serving as manger for UI initiatives.',
      workExperience: [
        {
          id: 'exp-check-1',
          role: 'Frontend Lead',
          company: 'Acme Cloud',
          location: 'Zurich',
          startDate: '2022-01',
          endDate: '',
          isCurrent: true,
          summary: '',
          highlights: [
            'Responsible for building React dashboards and driving 40% faster page loads.',
            'Built modular TypeScript UI components across 3 product lines.',
            'Built automated visual regression suites for core views.',
            'Built accessibility testing checklists without numbers.',
            'Built onboarding documentation for engineers.',
          ],
          technologies: ['React', 'TypeScript'],
          metrics: ['40% faster page loads'],
          sourceRefs: [],
        },
      ],
    });

    const design = applyTemplateToDesign('editorial-classic');
    const { report } = evaluateAtsCompatibility({
      profile,
      designConfig: design,
    });

    expect(report.checks).toHaveLength(27);
    expect(report.checks.filter((c) => c.tier === 'ats')).toHaveLength(14);
    expect(report.checks.filter((c) => c.tier === 'content')).toHaveLength(13);
    expect(report.contentMetrics).toBeDefined();
    expect(report.contentMetrics?.totalChecks).toBe(27);

    // Cliché detection ("synergy", "team player")
    expect(report.contentMetrics?.clichesFound).toEqual(
      expect.arrayContaining(['synergy', 'team player']),
    );
    const clicheCheck = report.checks.find((c) => c.id === 'content-cliches');
    expect(clicheCheck?.status).not.toBe('pass');

    // Repetition detector ("built" repeated 4x)
    const repeatedBuilt = report.contentMetrics?.repeatedWords.find(
      (r) => r.word === 'built',
    );
    expect(repeatedBuilt).toBeDefined();
    expect(repeatedBuilt?.count).toBeGreaterThanOrEqual(4);
    const repCheck = report.checks.find((c) => c.id === 'content-repetition');
    expect(repCheck?.status).not.toBe('pass');

    // Quantified bullet % (2 of 5 bullets have numbers/percentages -> 40%)
    expect(report.contentMetrics?.quantifiedBulletPercent).toBe(40);

    // Weak verb detection ("responsible for")
    expect(report.contentMetrics?.weakVerbsFound).toContain('responsible for');
    const weakCheck = report.checks.find((c) => c.id === 'content-weak-verbs');
    expect(weakCheck?.status).not.toBe('pass');

    // Spelling / doubled-word check ("the the" and "manger")
    const spellingCheck = report.checks.find((c) => c.id === 'content-spelling');
    expect(spellingCheck?.status).not.toBe('pass');
    expect(spellingCheck?.issueSamples?.join(' ')).toMatch(/the the/i);
    expect(spellingCheck?.issueSamples?.join(' ')).toMatch(/manger/i);
  });

  it('distinguishes high-specificity roles from vague buzzword-heavy listings in assessJobAuthenticity', () => {
    const clearListing = `
      Location: Zurich, Switzerland (Hybrid - 3 days on-site)
      Compensation: CHF 155,000 - CHF 175,000 base salary

      Responsibilities:
      - Architect our multi-brand React 19 and TypeScript design system used across 6 web applications.
      - Partner with accessibility specialists to enforce WCAG 2.1 AA compliance in CI pipelines.
      - Lead performance profiling and reduce p95 bundle render latency across customer dashboards.

      Requirements:
      - 5+ years of experience shipping production TypeScript, React, Next.js, and Playwright test suites.
      - Strong command of GraphQL, Tailwind CSS, and Node.js build tooling.
    `;

    const clearResult = assessJobAuthenticity(
      clearListing,
      'Senior Frontend Architect',
      'Helvetia Digital AG',
    );
    expect(clearResult.riskLevel).toBe('low');
    expect(clearResult.score).toBeGreaterThanOrEqual(75);
    expect(clearResult.greenFlags.length).toBeGreaterThanOrEqual(3);
    expect(clearResult.redFlags).toHaveLength(0);
    expect(clearResult.disclaimer).toBe(JOB_AUTHENTICITY_DISCLAIMER);

    const ghostListing =
      'Junior Rockstar Ninja Developer requiring 8+ years of experience, synergy, wear many hats, fast-paced hustle, and other duties as assigned.';
    const ghostResult = assessJobAuthenticity(
      ghostListing,
      'Junior Rockstar Ninja Developer',
      'Confidential',
    );
    expect(['elevated', 'moderate']).toContain(ghostResult.riskLevel);
    expect(ghostResult.riskLevel).toBe('elevated');
    expect(ghostResult.redFlags.length).toBeGreaterThanOrEqual(3);
    expect(ghostResult.disclaimer).toBe(JOB_AUTHENTICITY_DISCLAIMER);
  });

  it('applies sectionPlacementOverrides when partitioning two-column layouts', () => {
    const baseDesign = applyTemplateToDesign('premium-aurelia-split');
    const defaultPartition = partitionSectionsForLayout(baseDesign, true);

    expect(defaultPartition.sidebarKeys).toContain('skills');
    expect(defaultPartition.mainKeys).toContain('workExperience');

    const overriddenDesign = {
      ...baseDesign,
      sectionPlacementOverrides: {
        skills: 'main' as const,
        workExperience: 'sidebar' as const,
      },
    };
    const overriddenPartition = partitionSectionsForLayout(overriddenDesign, true);

    expect(overriddenPartition.mainKeys).toContain('skills');
    expect(overriddenPartition.sidebarKeys).not.toContain('skills');
    expect(overriddenPartition.sidebarKeys).toContain('workExperience');
    expect(overriddenPartition.mainKeys).not.toContain('workExperience');
  });

  it('localizes DOCX and TXT exports across de/es/nl/fr including all extended editorial sections', async () => {
    const enrichedProfile = CareerProfileSchema.parse({
      ...SAMPLE_DEMO_PROFILE,
      keyAchievements: [
        {
          id: 'ach-1',
          title: 'Design System Rollout',
          metric: '-44% UI defects',
          description: 'Adopted by 14 product squads in 2 quarters.',
          icon: 'trophy',
          sourceRefs: [],
        },
      ],
      strengths: [
        {
          id: 'str-1',
          title: 'Systems Thinking',
          description: 'Aligns token architecture with accessibility standards.',
          icon: 'compass',
          sourceRefs: [],
        },
      ],
      myTime: [
        { id: 'time-1', label: 'Architecture', percentage: 60, color: '#8C3F2B' },
        { id: 'time-2', label: 'Mentoring', percentage: 40, color: '#2F4858' },
      ],
      lifePhilosophy: {
        quote: 'Clarity is kindness in print and software.',
        author: 'Elena Vance',
      },
      interests: [
        { id: 'int-1', label: 'Swiss Typography' },
        { id: 'int-2', label: 'Alpine Trail Running' },
      ],
    });

    const baseDesign = applyTemplateToDesign('editorial-classic');
    const makeCv = (locale: AppLocale): CVDocument => ({
      id: `cv-i18n-${locale}`,
      userId: 'user-i18n-test',
      title: `Elena Vance (${locale})`,
      targetRole: 'Staff Design Engineer',
      targetCompany: 'Alpine Editorial Tech',
      jobAnalysisId: null,
      templateId: 'editorial-classic',
      profileSnapshot: enrichedProfile,
      designConfig: {
        ...baseDesign,
        documentLocale: locale,
      },
      atsReport: null,
      isDemo: false,
      createdAt: '2026-12-07T12:00:00.000Z',
      updatedAt: '2026-12-07T12:00:00.000Z',
    });

    // German DOCX & TXT
    const deCv = makeCv('de');
    const deDocx = await exportCvToDocx(deCv);
    expect(deDocx.subarray(0, 2).toString('ascii')).toBe('PK');
    const deZip = await JSZip.loadAsync(deDocx);
    const deXml = await deZip.file('word/document.xml')!.async('string');

    expect(deXml).toMatch(/Berufserfahrung|BERUFSERFAHRUNG/);
    expect(deXml).toContain('Heute');
    expect(deXml).toContain('Design System Rollout');
    expect(deXml).toContain('Systems Thinking');
    expect(deXml).toContain('Architecture');
    expect(deXml).toContain('Clarity is kindness in print and software.');
    expect(deXml).toContain('Swiss Typography');

    const deTxt = exportCvToTxt(deCv);
    expect(deTxt).toContain('BERUFSERFAHRUNG');
    expect(deTxt).toContain('Heute');
    expect(deTxt).toContain('WICHTIGSTE ERFOLGE');
    expect(deTxt).toContain('STÄRKEN');
    expect(deTxt).toContain('ZEITVERTEILUNG');
    expect(deTxt).toContain('ARBEITSPHILOSOPHIE');
    expect(deTxt).toContain('INTERESSEN');

    // Spanish, Dutch, French ongoing labels & section headings in DOCX + TXT
    const expectedLocales: Array<{
      locale: AppLocale;
      present: string;
      workHeading: string;
    }> = [
      { locale: 'es', present: 'Actualidad', workHeading: 'EXPERIENCIA LABORAL' },
      { locale: 'nl', present: 'Heden', workHeading: 'WERKERVARING' },
      { locale: 'fr', present: 'Présent', workHeading: 'EXPÉRIENCE PROFESSIONNELLE' },
    ];

    for (const { locale, present, workHeading } of expectedLocales) {
      const cv = makeCv(locale);
      const txt = exportCvToTxt(cv);
      expect(txt).toContain(present);
      expect(txt).toContain(workHeading);

      const docxBuf = await exportCvToDocx(cv);
      const zip = await JSZip.loadAsync(docxBuf);
      const xml = await zip.file('word/document.xml')!.async('string');
      expect(xml).toContain(present);
      expect(xml).toContain('Design System Rollout');
      expect(xml).toContain('Systems Thinking');
      expect(xml).toContain('Architecture');
      expect(xml).toContain('Swiss Typography');
    }
  });
});
