import { describe, expect, it } from 'vite-plus/test';
import {
  assessImportIdentity,
  computeImportMergePreview,
  shouldAutoApplyEmptyProfileImport,
} from '@/lib/profile-import-guard';
import { hasSubstantialCareerData } from '@/lib/profile-match-keys';
import { smartMergeProfiles } from '@/lib/profile-merger';
import { CareerProfileSchema, LanguageItemSchema, WorkExperienceItemSchema, type CareerProfile, type ProfileSummary, type WorkExperienceItem } from '@/types';

const makeRole = (id: string, company: string, role: string, startDate: string, endDate: string, extra: Partial<WorkExperienceItem> = {}): WorkExperienceItem =>
  WorkExperienceItemSchema.parse({ id, company, role, startDate, endDate, isCurrent: endDate === 'Present', ...extra });

type ProfileOverrides = Omit<Partial<CareerProfile>, 'personalDetails' | 'education' | 'skills'> & {
  linkedinUrl?: string;
  personalDetails?: Partial<Omit<CareerProfile['personalDetails'], 'photoConfig'>> & {
    photoConfig?: Partial<CareerProfile['personalDetails']['photoConfig']>;
  };
  education?: Array<Partial<CareerProfile['education'][number]> & { id: string; institution: string; degree: string }>;
  skills?: Array<Partial<CareerProfile['skills'][number]> & { id: string; name: string }>;
};

const makeProfile = (fullName: string, email: string, overrides: ProfileOverrides = {}): CareerProfile => {
  const { linkedinUrl = '', personalDetails, ...rest } = overrides;
  return CareerProfileSchema.parse({ personalDetails: { fullName, email, linkedinUrl, ...personalDetails }, ...rest });
};

const makeSummary = (id: string, fullName: string, email: string, isActive = false): ProfileSummary => ({
  id, label: fullName, fullName, email, headline: 'Engineer', completenessScore: 60, isActive, workCount: 1, skillsCount: 3, updatedAt: '2026-01-01T00:00:00.000Z',
});

describe('hasSubstantialCareerData', () => {
  it('returns false for starter shell and true when career sections exist', () => {
    expect(hasSubstantialCareerData(makeProfile('Local Studio', 'local@ateliercv.local'))).toBe(false);
    expect(hasSubstantialCareerData(makeProfile('A', 'a@t.dev', { headline: 'Staff Engineer' }))).toBe(true);
    expect(hasSubstantialCareerData(makeProfile('A', 'a@t.dev', { summary: 'Experienced builder.' }))).toBe(true);
    expect(hasSubstantialCareerData(makeProfile('A', 'a@t.dev', { workExperience: [makeRole('w1', 'Acme', 'Dev', '2022', 'Present')] }))).toBe(true);
    expect(hasSubstantialCareerData(makeProfile('A', 'a@t.dev', { education: [{ id: 'e1', institution: 'TU Delft', degree: 'BSc' }] }))).toBe(true);
    expect(hasSubstantialCareerData(makeProfile('A', 'a@t.dev', { skills: [{ id: 's1', name: 'TypeScript' }] }))).toBe(true);
  });
});

describe('assessImportIdentity', () => {
  const baseWork = [makeRole('w1', 'BrightPath', 'Frontend Engineer', '2020-01', '2023-01')];

  it('returns same for middle initial, comma flip, German umlaut/eszett, and marriage surname with email/slug', () => {
    const active = makeProfile('John Smith', 'john.smith@example.com', { linkedinUrl: 'https://www.linkedin.com/in/john-smith/', workExperience: baseWork });
    expect(assessImportIdentity(active, makeProfile('John A. Smith', 'john.smith@example.com')).verdict).toBe('same');
    expect(assessImportIdentity(active, makeProfile('Smith, John', 'john.smith@example.com')).verdict).toBe('same');

    const umlautActive = makeProfile('Lukas Müller', 'lukas@mueller.de', { workExperience: baseWork });
    expect(assessImportIdentity(umlautActive, makeProfile('Lukas Mueller', 'lukas@mueller.de')).verdict).toBe('same');
    const eszettActive = makeProfile('Hans Weiß', 'hans@weiss.de', { workExperience: baseWork });
    expect(assessImportIdentity(eszettActive, makeProfile('Hans Weiss', 'hans@weiss.de')).verdict).toBe('same');

    const maiden = makeProfile('Maria C. Smith', 'maria.smith@example.com', { linkedinUrl: 'https://linkedin.com/in/maria-smith', workExperience: baseWork });
    expect(assessImportIdentity(maiden, makeProfile('Maria C. Jansen', 'maria.smith@example.com')).verdict).toBe('same');
    expect(assessImportIdentity(maiden, makeProfile('Maria C. Jansen', 'new@jansen.nl', { linkedinUrl: 'https://linkedin.com/in/maria-smith' })).verdict).toBe('same');
  });

  it('flags siblings and coworkers as mismatch with name_diff', () => {
    const active = makeProfile('John Smith', 'john.smith@example.com', { workExperience: baseWork });
    const sibling = assessImportIdentity(active, makeProfile('María Smith', 'maria.smith@example.com', { workExperience: baseWork }));
    expect(sibling.verdict).toBe('mismatch');
    expect(sibling.reasons).toContain('name_diff');

    const coworker = assessImportIdentity(active, makeProfile('Daan Vermeer', 'daan@brightpath.example', {
      linkedinUrl: 'https://linkedin.com/in/daan-vermeer',
      workExperience: [makeRole('w2', 'BrightPath IT', 'Backend Engineer', '2020-02', '2023-05')],
    }));
    expect(coworker.verdict).toBe('mismatch');
    expect(coworker.reasons).toContain('name_diff');
  });

  it('returns uncertain for anonymized CVs and scanned PDFs without false mismatch', () => {
    const active = makeProfile('John Smith', 'john.smith@example.com', { workExperience: baseWork });
    const anon = assessImportIdentity(active, makeProfile('', '', { workExperience: [makeRole('w9', 'OtherCo', 'Dev', '2021', '2022')] }));
    expect(anon.verdict).toBe('uncertain');
    expect(anon.reasons).toContain('missing_incoming_identity');

    const scanned = assessImportIdentity(active, makeProfile('', ''), { isLikelyScanned: true });
    expect(scanned.verdict).toBe('uncertain');
    expect(scanned.reasons).toContain('scanned_pdf');
  });

  it('detects matchedOtherProfile in savedProfiles while excluding activeProfileId', () => {
    const active = makeProfile('John Smith', 'john.smith@example.com', { workExperience: baseWork });
    const saved = [makeSummary('p1', 'John Smith', 'john.smith@example.com', true), makeSummary('p2', 'Elena Vance', 'elena@vance.io')];
    const matchedOther = assessImportIdentity(active, makeProfile('Elena Vance', 'elena@vance.io'), { activeProfileId: 'p1', savedProfiles: saved });
    expect(matchedOther.matchedOtherProfile?.id).toBe('p2');
    expect(matchedOther.reasons).toContain('matched_other_profile');
    expect(assessImportIdentity(active, makeProfile('John Smith', 'john.smith@example.com'), { activeProfileId: 'p1', savedProfiles: saved }).matchedOtherProfile).toBeNull();
  });
});

describe('smartMergeProfiles', () => {
  it('merges BrightPath and BrightPath IT in same dates, preserves promotions and boomerang stints', () => {
    const base = makeProfile('John Smith', 'john.smith@example.com', {
      workExperience: [
        makeRole('w1', 'BrightPath', 'Software Engineer', '2016-01', '2018-06', { highlights: ['Built UI'] }),
        makeRole('w2', 'BrightPath', 'Junior Engineer', '2020-01', '2021-06'),
      ],
    });
    const incoming = makeProfile('John Smith', 'john.smith@example.com', {
      workExperience: [
        makeRole('i1', 'BrightPath IT', 'Software Engineer', '2016-01', '2018-06', { highlights: ['Led migration'] }),
        makeRole('i2', 'BrightPath', 'Senior Engineer', '2021-07', '2023-04'),
        makeRole('i3', 'BrightPath', 'Software Engineer', '2023-05', 'Present'),
      ],
    });
    const merged = smartMergeProfiles(base, incoming, 'merge');
    expect(merged.workExperience).toHaveLength(4);
    expect(merged.workExperience[0]?.highlights).toEqual(['Built UI', 'Led migration']);
  });

  it('dedups canonical skills and 5-locale languages without Zod default overwriting Elementary', () => {
    const base = makeProfile('A', 'a@t.dev', {
      skills: [{ id: 's1', name: 'js', proficiency: 'working' }, { id: 's2', name: 'Java' }, { id: 's3', name: 'PostgreSQL' }],
      languages: [LanguageItemSchema.parse({ id: 'l1', language: 'English', proficiency: 'Elementary' })],
    });
    const incoming = makeProfile('A', 'a@t.dev', {
      skills: [{ id: 'i1', name: 'JavaScript', proficiency: 'expert' }, { id: 'i2', name: 'MySQL' }],
      languages: [LanguageItemSchema.parse({ id: 'l2', language: 'Inglés' })],
    });
    const merged = smartMergeProfiles(base, incoming, 'merge');
    expect(merged.skills.map((s) => s.name)).toEqual(['JavaScript', 'Java', 'PostgreSQL', 'MySQL']);
    expect(merged.skills[0]?.proficiency).toBe('expert');
    expect(merged.languages).toHaveLength(1);
    expect(merged.languages[0]?.proficiency).toBe('Elementary');
  });

  it('applies choices, prevents cross-person replace leak, preserves same-person photo/email, and clamps 240 skills', () => {
    const base = makeProfile('Alice Owner', 'alice@test.dev', {
      headline: 'Current Headline',
      summary: 'Current long summary with enough characters to stay intact.',
      workExperience: [makeRole('w1', 'Acme', 'Lead', '2020', 'Present')],
      strengths: [{ id: 'st1', title: 'Mentoring', description: '', icon: 'sparkles', sourceRefs: [] }],
      personalDetails: { fullName: 'Alice Owner', email: 'alice@test.dev', photoConfig: { assetId: 'a1', dataUrl: '/api/assets/avatar?v=1' } },
    });
    const sameIncoming = makeProfile('Alice Owner', '', { headline: 'Incoming Headline', summary: 'Incoming summary' });
    const mergedChoices = smartMergeProfiles(base, sameIncoming, 'merge', { headline: 'incoming', summary: 'keep' });
    expect(mergedChoices.headline).toBe('Incoming Headline');
    expect(mergedChoices.summary).toBe(base.summary);

    const sameReplaced = smartMergeProfiles(base, sameIncoming, 'replace');
    expect(sameReplaced.personalDetails.email).toBe('alice@test.dev');
    expect(sameReplaced.personalDetails.photoConfig.assetId).toBe('a1');

    const crossReplaced = smartMergeProfiles(base, makeProfile('Bob Intruder', ''), 'replace');
    expect(crossReplaced.personalDetails.email).toBe('');
    expect(crossReplaced.personalDetails.photoConfig.assetId).toBeNull();
    expect(crossReplaced.strengths).toEqual([]);

    const skillsA = Array.from({ length: 120 }, (_, i) => ({ id: `a${i}`, name: `SkillA-${i}` }));
    const skillsB = Array.from({ length: 120 }, (_, i) => ({ id: `b${i}`, name: `SkillB-${i}` }));
    const clamped = smartMergeProfiles(makeProfile('A', 'a@t.dev', { skills: skillsA }), makeProfile('A', 'a@t.dev', { skills: skillsB }), 'merge');
    expect(clamped.skills).toHaveLength(200);
  });
});

describe('computeImportMergePreview', () => {
  it('reports added/enriched counts, conflicts, richnessComparison, and replaceLoss accurately', () => {
    const shortPdf = makeProfile('Alice', 'alice@t.dev', {
      headline: 'Developer',
      summary: 'Short bio.',
      workExperience: [makeRole('w1', 'BrightPath', 'Engineer', '2021-01', '2023-01', { highlights: ['Shipped v1'] })],
      skills: [{ id: 's1', name: 'React' }, { id: 's2', name: 'TypeScript' }],
    });
    const richZip = makeProfile('Alice', 'alice@t.dev', {
      headline: 'Principal Frontend Architect & Design Systems Lead',
      summary: 'Detailed executive summary covering 10 years of product engineering and architectural leadership across distributed teams.',
      workExperience: [
        makeRole('z1', 'BrightPath', 'Engineer', '2021-01', '2023-01', { highlights: ['Shipped v1', 'Cut bundle 40%'] }),
        makeRole('z2', 'Studio X', 'Staff Engineer', '2023-02', 'Present', { highlights: ['Built platform'] }),
      ],
      skills: [{ id: 'k1', name: 'React' }, { id: 'k2', name: 'TypeScript' }, { id: 'k3', name: 'Node.js' }, { id: 'k4', name: 'SQLite' }],
    });

    const intoShort = computeImportMergePreview(shortPdf, richZip);
    expect(intoShort.addedRoles).toBe(1);
    expect(intoShort.enrichedRoles).toBe(1);
    expect(intoShort.addedSkills).toBe(2);
    expect(intoShort.richnessComparison).toBe('richer');
    expect(intoShort.headlineConflict?.recommended).toBe('incoming');
    expect(intoShort.summaryConflict?.recommended).toBe('incoming');
    expect(intoShort.replaceLoss.hasLoss).toBe(false);

    const intoRich = computeImportMergePreview(richZip, shortPdf);
    expect(intoRich.richnessComparison).toBe('shorter');
    expect(intoRich.replaceLoss.hasLoss).toBe(true);
    expect(intoRich.replaceLoss.lostRoles).toBe(1);
    expect(intoRich.replaceLoss.richnessDropPct).toBeGreaterThan(0);
  });

  it('allows direct auto-apply only on genuinely empty profiles without other-person collisions', () => {
    const emptyBase = makeProfile('', '');
    const richIncoming = makeProfile('Alex Rivera', 'alex.rivera@example.com', {
      workExperience: [makeRole('w1', 'Northwind Digital', 'Frontend Engineer', '2019-04', '2025-12')],
      skills: [{ id: 's1', name: 'React' }, { id: 's2', name: 'TypeScript' }],
    });

    expect(shouldAutoApplyEmptyProfileImport(emptyBase, richIncoming, { activeProfileId: 'p1', savedProfiles: [makeSummary('p1', 'Unnamed', '', true)] })).toBe(true);
    expect(shouldAutoApplyEmptyProfileImport(emptyBase, richIncoming, { activeProfileId: 'p1', savedProfiles: [makeSummary('p1', 'Unnamed', '', true), makeSummary('p2', 'Alex Rivera', 'alex.rivera@example.com')] })).toBe(false);
    expect(shouldAutoApplyEmptyProfileImport(emptyBase, richIncoming, { activeProfileId: 'p1', isLikelyScanned: true })).toBe(false);

    const populatedBase = makeProfile('Existing User', 'ex@test.dev', {
      workExperience: [makeRole('w0', 'Old Co', 'Dev', '2018-01', '2020-01')],
    });
    expect(shouldAutoApplyEmptyProfileImport(populatedBase, richIncoming, { activeProfileId: 'p1' })).toBe(false);
  });
});
