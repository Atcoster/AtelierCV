import { describe, expect, it } from 'vite-plus/test';
import {
  buildDefaultStudioNavItems,
  isStudioNavActive,
} from '@/components/layout/app-shell-nav-utils';
import { generateTailoredCV } from '@/lib/ai/cv-gen/baseline';
import { getCachedMessages } from '@/lib/i18n';
import { applyTemplateToDesign, getLocalizedSampleProfile } from '@/lib/templates';
import { JobAnalysisSchema } from '@/types';

describe('6-tab single-concept studio navigation & guided flow contracts', () => {
  it('returns 6 distinct single-concept top-level tabs with 4 mobile quick links', () => {
    const messages = getCachedMessages('en');
    const items = buildDefaultStudioNavItems(messages);

    expect(items.map((item) => item.href)).toEqual([
      '/dashboard',
      '/cvs',
      '/templates',
      '/profile',
      '/cover-letters',
      '/applications',
    ]);
    expect(items.filter((item) => item.mobileQuick === true)).toHaveLength(4);
    expect(items.every((item) => Boolean(item.mobileLabel?.trim()))).toBe(true);
  });

  it('keeps active navigation highlighted cleanly per dedicated hub route', () => {
    expect(isStudioNavActive('/dashboard', '/dashboard')).toBe(true);
    expect(isStudioNavActive('/cvs', '/dashboard')).toBe(false);
    expect(isStudioNavActive('/cvs', '/cvs')).toBe(true);
    expect(isStudioNavActive('/create', '/cvs')).toBe(true);
    expect(isStudioNavActive('/editor/abc', '/cvs')).toBe(true);
    expect(isStudioNavActive('/templates', '/templates')).toBe(true);
    expect(isStudioNavActive('/profile', '/dashboard')).toBe(false);

    expect(isStudioNavActive('/applications', '/applications')).toBe(true);
    expect(isStudioNavActive('/tools', '/applications')).toBe(true);
    expect(isStudioNavActive('/cover-letters', '/applications')).toBe(false);
  });

  it('preserves custom/cloned template colors and atsFriendlyMode when preserveCustomDesign is true', () => {
    const profile = getLocalizedSampleProfile('en');
    const clonedDesign = {
      ...applyTemplateToDesign('creative-atelier'),
      colors: {
        ...applyTemplateToDesign('creative-atelier').colors,
        primary: '#7c2d12',
        accent: '#ea580c',
        headings: '#431407',
      },
      atsFriendlyMode: false,
    };

    const fakeJobAnalysis = JobAnalysisSchema.parse({
      id: 'job-1',
      userId: 'user-1',
      sourceUrl: null,
      rawDescription: 'Senior Engineer',
      companyName: 'Acme Corp',
      jobTitle: 'Senior Engineer',
      analysis: {
        mustHaveSkills: ['TypeScript'],
        niceToHaveSkills: [],
        keywords: [],
        seniority: 'senior',
      },
      designRecommendation: {
        recommendedTemplateId: 'editorial-classic',
        recommendedPalette: {
          primary: '#111827',
          accent: '#2563eb',
          headings: '#111827',
        },
        atsStrictness: 'strict',
        rationale: 'Test recommendation rationale',
      },
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });

    const payload = generateTailoredCV({
      profile,
      jobAnalysis: fakeJobAnalysis,
      designRecommendation: fakeJobAnalysis.designRecommendation,
      templateId: 'custom-clone-1',
      customDesignConfig: clonedDesign,
      preserveCustomDesign: true,
      documentLocale: 'es',
      style: 'minimalist',
      useCompanyDesign: true,
      defaultPaperSize: 'A4',
    });

    expect(payload.templateId).toBe('custom-clone-1');
    expect(payload.designConfig.colors.primary).toBe('#7c2d12');
    expect(payload.designConfig.colors.accent).toBe('#ea580c');
    expect(payload.designConfig.atsFriendlyMode).toBe(false);
    expect(payload.designConfig.documentLocale).toBe('es');
  });
});
