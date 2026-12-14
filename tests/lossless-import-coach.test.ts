import JSZip from 'jszip';
import { describe, expect, it } from 'vite-plus/test';
import { extractWorkMode, reconstructProfileFromText } from '@/lib/parsers';
import { normalizeLoadedProfile } from '@/lib/parsers/lossless-capture';
import {
  assignUnassignedToAdditionalSection, assignUnassignedToEducation, assignUnassignedToExperience,
  assignUnassignedToLanguages, assignUnassignedToProject, assignUnassignedToSkills,
  assignUnassignedToSummary, dismissUnassignedItem,
} from '@/components/profile/unassigned-inbox-utils';
import { analyzeProfileCoachItems } from '@/components/profile/smart-coach-utils';
import { formatLocationWithWorkMode } from '@/lib/i18n/cv-labels';
import { exportCvToDocx, exportCvToTxt } from '@/lib/export';
import { applyTemplateToDesign } from '@/lib/templates';
import { CareerProfileSchema, type CareerProfile, type CVDocument } from '@/types';

function makeCv(workMode: '' | 'remote' | 'hybrid' | 'onsite', locale: 'en' | 'es' | 'nl' | 'de' | 'fr'): CVDocument {
  const now = '2026-12-08T12:00:00.000Z';
  const designConfig = applyTemplateToDesign('editorial-classic');
  designConfig.documentLocale = locale;
  const profileSnapshot = CareerProfileSchema.parse({
    personalDetails: { fullName: 'Elena Vance', email: 'elena@example.com', location: 'Madrid, Spain' },
    headline: 'Staff Design Engineer',
    summary: 'Experienced systems engineer building accessible web platforms.',
    workExperience: [{
      id: 'exp-1', company: 'Alpine Cloud', role: 'Staff Engineer', location: 'Madrid, Spain',
      workMode, employmentType: 'Full-time', startDate: '2022-01', endDate: 'Present', isCurrent: true,
      summary: 'Led architecture.', highlights: ['Delivered design tokens across 14 teams.'],
      technologies: ['TypeScript'], metrics: [],
    }],
  });
  return {
    id: 'cv-qa', userId: 'user-qa', title: 'Elena Vance CV', targetRole: 'Staff Engineer',
    targetCompany: 'Alpine Cloud', jobAnalysisId: null, templateId: 'editorial-classic',
    profileSnapshot, designConfig, atsReport: null, isDemo: false, createdAt: now, updatedAt: now,
  };
}

describe('extractWorkMode across EN/ES/NL/DE/FR', () => {
  it.each([
    ['San Francisco, CA (Remote)', 'remote', 'San Francisco, CA'],
    ['Madrid, Spain · Remoto', 'remote', 'Madrid, Spain'],
    ['Amsterdam, Netherlands · Op afstand', 'remote', 'Amsterdam, Netherlands'],
    ['Barcelona, Spain (Híbrido)', 'hybrid', 'Barcelona, Spain'],
    ['London, UK - On-site', 'onsite', 'London, UK'],
    ['Valencia, Spain · Presencial', 'onsite', 'Valencia, Spain'],
    ['München, Deutschland · Vor Ort', 'onsite', 'München, Deutschland'],
    ['Paris, France (Télétravail)', 'remote', 'Paris, France'],
    ['Zurich, Switzerland', '', 'Zurich, Switzerland'],
  ] as const)('extracts workMode from %s cleanly', (input, expectedMode, expectedClean) => {
    expect(extractWorkMode(input)).toEqual({ workMode: expectedMode, cleaned: expectedClean });
  });
});

describe('Zero-loss reconstructProfileFromText', () => {
  it('captures pre-job orphans, unrecognized sections, full bullets, and multi-language workMode', () => {
    const longBullet = 'Architected a deterministic multi-tenant rendering pipeline with full WCAG 2.1 AA compliance, automated regression gates, zero-downtime blue-green rollouts, and real-time telemetry across 18 regional clusters without truncating any technical achievement details.';
    const rawText = [
      'Jordan Meyer',
      'jordan@example.com | Amsterdam, Netherlands',
      'Experience',
      'Relocation note before first role: authorized to work across the EU without sponsorship.',
      'Senior Frontend Engineer',
      'Nordic Cloud · Full-time',
      'Jan 2022 - Present · 3 yrs',
      'Amsterdam, Netherlands · Op afstand',
      `- ${longBullet}`,
      'Ingeniero de Software',
      'Iberia Tech',
      'Mar 2019 - Dec 2021',
      'Madrid, Spain (Híbrido)',
      '- Built accessible React workflows.',
      'Courses & Bootcamps',
      '- Distributed Systems Intensive at Delft Academy (2024)',
      'Driving License',
      '- Category B clean European license',
    ].join('\n');

    const { profile } = reconstructProfileFromText(rawText, { sourceType: 'pdf', fileName: 'cv.pdf' });
    expect(profile.workExperience.length).toBeGreaterThanOrEqual(2);
    expect(profile.workExperience[0]?.workMode).toBe('remote');
    expect(profile.workExperience[0]?.location).toBe('Amsterdam, Netherlands');
    expect(profile.workExperience[0]?.highlights).toContain(longBullet);
    expect(profile.workExperience[1]?.workMode).toBe('hybrid');
    expect(profile.workExperience[1]?.location).toBe('Madrid, Spain');

    const items = profile.unassignedItems ?? [];
    const unassignedTexts = items.map((i) => i.text).join('\n');
    expect(unassignedTexts).toContain('Relocation note before first role: authorized to work across the EU without sponsorship.');
    expect(unassignedTexts).toContain('Distributed Systems Intensive at Delft Academy (2024)');
    expect(unassignedTexts).toContain('Category B clean European license');
    expect(items.some((i) => i.sourceHint === 'Courses & Bootcamps')).toBe(true);
    expect(items.some((i) => i.sourceHint === 'Driving License')).toBe(true);
  });
});

describe('Unassigned inbox mutators & Smart Coach prioritization', () => {
  it('routes unassigned items to every target cleanly and dismisses items', () => {
    let profile: CareerProfile = CareerProfileSchema.parse({});
    profile = {
      ...profile,
      unassignedItems: [
        { id: 'u1', text: 'Led migration to React 19', sourceHint: 'Experience', suggestedTarget: 'workExperience', reason: 'orphan' },
        { id: 'u2', text: 'OpenGrid UI\nA11y table primitives', sourceHint: 'Projects', suggestedTarget: 'projects', reason: 'unplaced' },
        { id: 'u3', text: 'B.Sc. Computer Science', sourceHint: 'Education', suggestedTarget: 'education', reason: 'unplaced' },
        { id: 'u4', text: 'TypeScript, Playwright | Docker', sourceHint: 'Tools', suggestedTarget: 'skills', reason: 'unplaced' },
        { id: 'u5', text: 'Ten years shipping design systems.', sourceHint: 'Summary', suggestedTarget: 'summary', reason: 'unplaced' },
        { id: 'u6', text: 'EU Driving License B', sourceHint: 'Driving License', suggestedTarget: 'additionalSections', reason: 'unrecognized-section' },
        { id: 'u7', text: 'Temporary note to discard', sourceHint: 'Document', suggestedTarget: 'additionalSections', reason: 'unplaced' },
      ],
    };

    profile = assignUnassignedToExperience(profile, 'u1', 'Led migration to React 19', '__new__');
    expect(profile.workExperience).toHaveLength(1);
    expect(profile.workExperience[0]?.highlights).toEqual(['Led migration to React 19']);
    profile = assignUnassignedToExperience(profile, 'u1-dup', 'Added telemetry guardrails', profile.workExperience[0]!.id);
    expect(profile.workExperience[0]?.highlights).toContain('Added telemetry guardrails');

    profile = assignUnassignedToProject(profile, 'u2', 'OpenGrid UI\nA11y table primitives');
    expect(profile.projects[0]?.name).toBe('OpenGrid UI');
    expect(profile.projects[0]?.summary).toBe('A11y table primitives');

    profile = assignUnassignedToEducation(profile, 'u3', 'B.Sc. Computer Science');
    expect(profile.education[0]?.degree).toBe('B.Sc. Computer Science');

    profile = assignUnassignedToSkills(profile, 'u4', 'TypeScript, Playwright | Docker');
    expect(profile.skills.map((s) => s.name)).toEqual(['TypeScript', 'Playwright', 'Docker']);

    profile = assignUnassignedToSummary(profile, 'u5', 'Ten years shipping design systems.');
    expect(profile.summary).toBe('Ten years shipping design systems.');

    profile = assignUnassignedToAdditionalSection(profile, 'u6', 'EU Driving License B', 'Driving License');
    expect(profile.additionalSections[0]?.title).toBe('Driving License');
    expect(profile.additionalSections[0]?.items[0]?.title).toBe('EU Driving License B');

    profile = dismissUnassignedItem(profile, 'u7');
    expect(profile.unassignedItems).toHaveLength(0);

    const langSplit = assignUnassignedToLanguages(
      { ...profile, unassignedItems: [{ id: 'u8', text: 'Papiamento (Native or Bilingual) Spanish (Native or Bilingual)', sourceHint: 'Languages', suggestedTarget: 'languages', reason: 'unplaced' }] },
      'u8',
      'Papiamento (Native or Bilingual) Spanish (Native or Bilingual)',
    );
    expect(langSplit.languages.map((l) => [l.language, l.proficiency])).toEqual([['Papiamento', 'Native'], ['Spanish', 'Native']]);

    const normalized = normalizeLoadedProfile({
      ...langSplit,
      workExperience: [{ ...makeCv('', 'en').profileSnapshot.workExperience[0]!, startDate: 'April 2019', endDate: 'December 2025', isCurrent: false }],
      unassignedItems: [{ id: 'u9', text: 'Papiamento (Native or Bilingual) Spanish (Native or Bilingual)', sourceHint: 'Languages', suggestedTarget: 'languages', reason: 'unplaced-text' }],
    });
    expect(normalized.changed).toBe(true);
    expect(normalized.profile.workExperience[0]?.startDate).toBe('Apr 2019');
    expect(normalized.profile.workExperience[0]?.endDate).toBe('Dec 2025');
    expect(normalized.profile.unassignedItems).toHaveLength(0);
  });

  it('surfaces unassigned-items first and missing-work-mode for roles without workMode', () => {
    const profile = CareerProfileSchema.parse({
      personalDetails: { fullName: 'Elena Vance', email: 'elena@example.com', location: 'Madrid, Spain' },
      headline: 'Staff Design Engineer',
      summary: 'Staff Design Engineer with 9+ years leading accessible frontend architectures.',
      workExperience: [{
        id: 'exp-1', company: 'Alpine', role: 'Staff Engineer', location: 'Madrid, Spain',
        workMode: '', employmentType: 'Full-time', startDate: '2022-01', endDate: 'Present', isCurrent: true,
        summary: 'Led architecture.', highlights: ['Delivered design tokens across 14 product teams.'],
        technologies: [], metrics: [],
      }],
      unassignedItems: [{ id: 'u1', text: 'Category B License', sourceHint: 'Driving License', suggestedTarget: 'additionalSections', reason: 'unrecognized-section' }],
    });

    const items = analyzeProfileCoachItems(profile);
    expect(items[0]?.kind).toBe('unassigned-items');
    expect(items[0]?.count).toBe(1);
    expect(items.some((i) => i.kind === 'missing-work-mode' && i.expId === 'exp-1')).toBe(true);

    const withMode = { ...profile, unassignedItems: [], workExperience: [{ ...profile.workExperience[0]!, workMode: 'remote' as const }] };
    const updated = analyzeProfileCoachItems(withMode);
    expect(updated.some((i) => i.kind === 'unassigned-items' || i.kind === 'missing-work-mode')).toBe(false);
  });
});

describe('formatLocationWithWorkMode & TXT / DOCX exports', () => {
  it('formats localized workMode when present and omits cleanly when empty across TXT & DOCX', async () => {
    expect(formatLocationWithWorkMode('Madrid, Spain', 'remote', 'es')).toBe('Madrid, Spain · Remoto');
    expect(formatLocationWithWorkMode('Amsterdam', 'remote', 'nl')).toBe('Amsterdam · Op afstand');
    expect(formatLocationWithWorkMode('Paris', 'remote', 'fr')).toBe('Paris · Télétravail');
    expect(formatLocationWithWorkMode('Berlin', 'onsite', 'de')).toBe('Berlin · Vor Ort');
    expect(formatLocationWithWorkMode('Madrid, Spain', '', 'es')).toBe('Madrid, Spain');

    const esTxt = exportCvToTxt(makeCv('remote', 'es'));
    expect(esTxt).toContain('Madrid, Spain · Remoto');
    const emptyTxt = exportCvToTxt(makeCv('', 'es'));
    expect(emptyTxt).toContain('Madrid, Spain');
    expect(emptyTxt).not.toContain('Madrid, Spain ·');
    expect(emptyTxt).not.toContain('Remoto');

    const esDocx = await exportCvToDocx(makeCv('remote', 'es'));
    expect(esDocx.subarray(0, 2).toString('ascii')).toBe('PK');
    const esXml = await (await JSZip.loadAsync(esDocx)).file('word/document.xml')!.async('string');
    expect(esXml).toContain('Madrid, Spain · Remoto');

    const emptyDocx = await exportCvToDocx(makeCv('', 'es'));
    const emptyXml = await (await JSZip.loadAsync(emptyDocx)).file('word/document.xml')!.async('string');
    expect(emptyXml).toContain('Madrid, Spain');
    expect(emptyXml).not.toContain('Madrid, Spain ·');
    expect(emptyXml).not.toContain('Remoto');
  });
});
