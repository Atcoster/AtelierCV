import { describe, expect, it } from 'vite-plus/test';
import { CVDesignConfigSchema, CareerProfileSchema } from '@/types';
import { buildOpeningVerbFrequency, lintBulletText } from '@/lib/ats';
import { buildMatchedCvCoverLetterDesign } from '@/lib/templates/cover-letter-templates';
import { buildTailoredCvCreateHref } from '@/components/applications/dossier-helpers';

describe('Phase 3 UX helpers', () => {
  it('detects all 6 live bullet lint flags and strong quantified bullets', () => {
    expect(lintBulletText('   ').status).toBe('empty');

    const shortRes = lintBulletText('Shipped faster.');
    expect(shortRes.flags).toContain('tooShort');
    expect(shortRes.flags).toContain('missingMetric');

    const longBullet = `${Array.from({ length: 48 }, () => 'built').join(' ')} 20%`;
    expect(lintBulletText(longBullet).flags).toContain('tooLong');

    const weakRes = lintBulletText('Responsible for maintaining 4 regional microservices in production.');
    expect(weakRes.flags).toContain('weakVerb');
    expect(weakRes.flags).not.toContain('missingMetric');

    const clicheRes = lintBulletText('Hardworking results-driven engineer improving API uptime by 12%.');
    expect(clicheRes.flags).toContain('cliche');

    const profile = CareerProfileSchema.parse({
      workExperience: [
        {
          id: 'exp-1',
          company: 'Acme',
          role: 'Staff Engineer',
          highlights: [
            'Built low-latency query cache reducing p95 latency by 35%.',
            'Built automated release pipeline cutting deploy time by 50%.',
            'Built TypeScript SDK adopted by 120 external enterprise teams.',
          ],
        },
      ],
    });
    const freq = buildOpeningVerbFrequency(profile);
    expect(freq.get('built')).toBe(3);

    const repeatedRes = lintBulletText(
      'Built low-latency query cache reducing p95 latency by 35%.',
      freq,
    );
    expect(repeatedRes.flags).toContain('repeatedVerb');
    expect(repeatedRes.repeatedVerb).toBe('built');
    expect(repeatedRes.repeatedCount).toBe(3);

    const strongRes = lintBulletText(
      'Architected event-driven ledger cutting reconciliation defects by 44% across 6 regions.',
    );
    expect(strongRes.status).toBe('strong');
    expect(strongRes.flags).toEqual([]);
  });

  it('mirrors CV typography, colors, and paper size 1:1 into cover letter design with optional accent override', () => {
    const cvDesign = CVDesignConfigSchema.parse({
      templateId: 'technical-folio',
      paperSize: { format: 'Letter', widthMm: 215.9, heightMm: 279.4 },
      typography: {
        headingFont: 'Space Grotesk',
        bodyFont: 'IBM Plex Sans',
        monoFont: 'JetBrains Mono',
        fontSizePt: 9.8,
        lineHeight: 1.48,
      },
      colors: {
        primary: '#1E3A8A',
        accent: '#0284C7',
      },
    });

    const mirrored = buildMatchedCvCoverLetterDesign(cvDesign);
    expect(mirrored.paperSize.format).toBe('Letter');
    expect(mirrored.typography.headingFont).toBe('Space Grotesk');
    expect(mirrored.typography.bodyFont).toBe('IBM Plex Sans');
    expect(mirrored.colors.primary).toBe('#1E3A8A');
    expect(mirrored.colors.accent).toBe('#0284C7');

    const overridden = buildMatchedCvCoverLetterDesign(cvDesign, '#7F1D1D');
    expect(overridden.colors.accent).toBe('#7F1D1D');
    expect(overridden.typography.headingFont).toBe('Space Grotesk');
  });

  it('builds a tailored CV creation href preserving application context parameters', () => {
    const href = buildTailoredCvCreateHref(
      {
        companyName: 'Linearis Press',
        roleTitle: 'Staff Frontend Architect',
        jobAnalysisId: 'analysis-99',
        notes: 'Must own design systems and accessibility.',
      },
      'app-42',
    );
    const parsed = new URL(href, 'http://localhost');
    expect(parsed.pathname).toBe('/create');
    expect(parsed.searchParams.get('source')).toBe('existing');
    expect(parsed.searchParams.get('applicationId')).toBe('app-42');
    expect(parsed.searchParams.get('company')).toBe('Linearis Press');
    expect(parsed.searchParams.get('role')).toBe('Staff Frontend Architect');
    expect(parsed.searchParams.get('jobAnalysisId')).toBe('analysis-99');
    expect(parsed.searchParams.get('jobDescription')).toBe('Must own design systems and accessibility.');
  });
});
