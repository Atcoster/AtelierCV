import { describe, expect, it } from 'vite-plus/test';
import { ATSReportSchema, JobApplicationSchema, type CVDocument, type JobApplication } from '@/types';
import {
  buildAtsScoreSeries,
  buildPipelineSeries,
  buildWeeklyActivitySeries,
} from '@/components/dashboard/dashboard-metrics';
import {
  buildDefaultStudioNavItems,
  isStudioNavActive,
} from '@/components/layout/app-shell-nav-utils';
import { getMessages } from '@/lib/i18n/messages';
import { applyTemplateToDesign, SAMPLE_DEMO_PROFILE } from '@/lib/templates';

function makeDummyCv(id: string, title: string, updatedAt: string, score?: number): CVDocument {
  return {
    id,
    userId: 'u1',
    title,
    targetRole: 'Engineer',
    targetCompany: 'Acme',
    jobAnalysisId: null,
    templateId: 'editorial-classic',
    profileSnapshot: SAMPLE_DEMO_PROFILE,
    designConfig: applyTemplateToDesign('editorial-classic'),
    atsReport:
      typeof score === 'number'
        ? ATSReportSchema.parse({
            score,
            evaluatedAt: updatedAt,
          })
        : null,
    isDemo: false,
    createdAt: updatedAt,
    updatedAt,
  };
}

function makeDummyApp(id: string, status: JobApplication['status'], updatedAt: string): JobApplication {
  return JobApplicationSchema.parse({
    id,
    userId: 'u1',
    companyName: 'Acme',
    roleTitle: 'Engineer',
    status,
    appliedAt: updatedAt,
    createdAt: updatedAt,
    updatedAt,
  });
}

describe('Single-concept navigation and dashboard chart metrics', () => {
  it('exposes 6 clean single-concept sidebar navigation items across locales', () => {
    for (const locale of ['en', 'es', 'de', 'fr', 'nl'] as const) {
      const items = buildDefaultStudioNavItems(getMessages(locale));
      expect(items).toHaveLength(6);
      expect(items.map((i) => i.href)).toEqual([
        '/dashboard',
        '/cvs',
        '/templates',
        '/profile',
        '/cover-letters',
        '/applications',
      ]);
      for (const item of items) {
        expect(item.label).not.toMatch(/&|\s+y\s+/i);
      }
    }

    expect(isStudioNavActive('/dashboard', '/dashboard')).toBe(true);
    expect(isStudioNavActive('/cvs', '/dashboard')).toBe(false);
    expect(isStudioNavActive('/cvs', '/cvs')).toBe(true);
    expect(isStudioNavActive('/editor/123', '/cvs')).toBe(true);
    expect(isStudioNavActive('/templates', '/templates')).toBe(true);
  });

  it('aggregates real pipeline stages, ATS scores, and 8-week studio activity', () => {
    const now = new Date('2026-12-10T12:00:00Z');
    const cvs = [
      makeDummyCv('c1', 'Staff Frontend', '2026-12-09T10:00:00Z', 92),
      makeDummyCv('c2', 'Product Lead', '2026-12-01T10:00:00Z', 76),
      makeDummyCv('c3', 'Draft', '2026-11-20T10:00:00Z'),
    ];
    const apps = [
      makeDummyApp('a1', 'saved', '2026-12-09T10:00:00Z'),
      makeDummyApp('a2', 'applied', '2026-12-08T10:00:00Z'),
      makeDummyApp('a3', 'interviewing', '2026-12-02T10:00:00Z'),
    ];

    const pipeline = buildPipelineSeries(apps);
    expect(pipeline.find((p) => p.id === 'saved')?.count).toBe(1);
    expect(pipeline.find((p) => p.id === 'applied')?.count).toBe(1);
    expect(pipeline.find((p) => p.id === 'interviewing')?.count).toBe(1);

    const ats = buildAtsScoreSeries(cvs);
    expect(ats.items).toHaveLength(2);
    expect(ats.averageScore).toBe(84);

    const weekly = buildWeeklyActivitySeries(cvs, apps, now);
    expect(weekly.weeks).toHaveLength(8);
    expect(weekly.totalRecentActions).toBe(6);
  });
});
