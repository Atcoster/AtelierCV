import { describe, expect, it } from 'vite-plus/test';
import { mergeSameCompanyRoles } from '@/components/profile/role-merge-utils';
import { analyzeProfileCoachItems } from '@/components/profile/smart-coach-utils';
import { normalizeLoadedProfile } from '@/lib/parsers/profile-normalizer';
import { CareerProfileSchema } from '@/types';

describe('Loaded Profile Backfill & Same-Company 1-Click Merge', () => {
  it('promotes multi-paragraph LinkedIn wall summaries to highlights, backfills technologies, and leaves short summaries untouched', () => {
    const legacySaved = CareerProfileSchema.parse({
      personalDetails: { fullName: 'Jordan Vance', email: 'jordan.vance@example.com', location: 'Switzerland' },
      headline: 'Staff Frontend Engineer',
      summary: 'Staff Frontend Engineer with 10+ years of experience delivering web platforms.',
      workExperience: [
        {
          id: 'exp-1',
          company: 'Helvetia Cloud',
          role: 'Staff Frontend Engineer',
          startDate: 'March 2021',
          endDate: 'October 2024',
          summary:
            'Designed responsive interfaces using React, TypeScript, Vite, and Tailwind CSS.\n\nImplemented client data layers with Redux Toolkit, Zustand, TanStack Query, and PostgreSQL.',
          highlights: [],
          technologies: [],
        },
        {
          id: 'exp-short',
          company: 'Studio',
          role: 'Advisor',
          startDate: 'Jan 2018',
          endDate: 'May 2018',
          summary: 'Provided strategic advice on accessible architecture.',
          highlights: [],
          technologies: [],
        },
      ],
    });

    const res = normalizeLoadedProfile(legacySaved);
    expect(res.changed).toBe(true);
    expect(res.profile.workExperience[0]?.startDate).toBe('Mar 2021');
    expect(res.profile.workExperience[0]?.endDate).toBe('Oct 2024');
    expect(res.profile.workExperience[0]?.summary).toBe('');
    expect(res.profile.workExperience[0]?.highlights).toHaveLength(2);
    expect(res.profile.workExperience[0]?.technologies).toEqual(
      expect.arrayContaining(['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Redux Toolkit', 'Zustand', 'TanStack Query', 'PostgreSQL']),
    );
    expect(res.profile.workExperience[1]?.summary).toBe('Provided strategic advice on accessible architecture.');
    expect(res.profile.workExperience[1]?.highlights).toHaveLength(0);
  });

  it('offers a 1-click same-company merge in Smart Coach and preserves full date span, bullets, and tech', () => {
    const profile = CareerProfileSchema.parse({
      personalDetails: { fullName: 'Jordan Vance', email: 'jordan.vance@example.com', location: 'Switzerland' },
      headline: 'Staff Frontend Engineer',
      summary: 'Staff Frontend Engineer specializing in React, TypeScript, and Node.js systems.',
      workExperience: [
        {
          id: 'comp-2',
          company: 'Alpine Grid AG',
          role: 'Senior TypeScript Developer',
          location: 'Basel, Switzerland',
          startDate: 'Feb 2019',
          endDate: 'Feb 2021',
          highlights: ['Shipped modular web applications across customer portals using React, Vue, and TypeScript.'],
          technologies: ['React', 'Vue', 'TypeScript', 'Node.js'],
        },
        {
          id: 'comp-1',
          company: 'Alpine Grid AG',
          role: 'Frontend Developer',
          location: 'Basel, Basel-Stadt, Switzerland',
          startDate: 'Sep 2018',
          endDate: 'Jan 2019',
          summary: '',
          highlights: [],
          technologies: [],
        },
      ],
    });

    const coachBefore = analyzeProfileCoachItems(profile);
    const mergeItem = coachBefore.find((item) => item.kind === 'same-company-merge');
    expect(mergeItem).toBeDefined();
    expect(mergeItem?.company).toBe('Alpine Grid AG');
    expect(mergeItem?.mergedRange).toBe('Sep 2018 – Feb 2021');

    const merged = mergeSameCompanyRoles(profile, mergeItem!.expId!, mergeItem!.secondaryExpId!);
    expect(merged.workExperience).toHaveLength(1);
    expect(merged.workExperience[0]?.role).toBe('Senior TypeScript Developer');
    expect(merged.workExperience[0]?.startDate).toBe('Sep 2018');
    expect(merged.workExperience[0]?.endDate).toBe('Feb 2021');
    expect(merged.workExperience[0]?.technologies).toEqual(
      expect.arrayContaining(['React', 'Vue', 'TypeScript', 'Node.js']),
    );
    expect(merged.workExperience[0]?.highlights).toHaveLength(1);

    const coachAfter = analyzeProfileCoachItems(merged);
    expect(coachAfter.some((item) => item.kind === 'same-company-merge' || item.kind === 'weak-role-desc')).toBe(false);
  });
});
