import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';
import {
  isLikelyProseSentence, isPlausibleDatelessRoleLine,
  isSuspiciousProseExperience, reconstructProfileFromText,
} from '@/lib/parsers';
import { analyzeProfileCoachItems, mergeExperienceIntoPrevious } from '@/components/profile/smart-coach-utils';
import type { ProfileCoachResponse } from '@/lib/ai';
import { closeDb, getDb } from '@/lib/db/client';
import { createApp } from '@/server/app';
import { CareerProfileSchema } from '@/types';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-profile-coach-'));
const dbPath = path.join(tempDir, 'profile-coach.db');
let savedDbPath: string | undefined;

beforeAll(() => {
  savedDbPath = process.env.ATELIER_DB_PATH;
  process.env.ATELIER_DB_PATH = dbPath;
  getDb();
});

afterAll(() => {
  closeDb();
  if (savedDbPath === undefined) delete process.env.ATELIER_DB_PATH;
  else process.env.ATELIER_DB_PATH = savedDbPath;
  fs.rmSync(tempDir, { recursive: true, force: true });
});

async function getDemoCookie(app: ReturnType<typeof createApp>): Promise<string> {
  const demoRes = await app.request('http://localhost/api/auth/demo', { method: 'POST' });
  expect(demoRes.status).toBe(200);
  const cookiePair = (demoRes.headers.get('Set-Cookie') ?? '').split(';')[0] ?? '';
  expect(cookiePair).toContain('atelier_session=');
  return cookiePair;
}

describe('Experience Parser Heuristics & Regression Guard', () => {
  it('keeps the exact user prose snippet inside ONE clean work experience instead of splitting on "at"', () => {
    const rawCv = [
      'Alex Rivera', 'alex@example.com | Amsterdam, Netherlands', 'Experience',
      'Full-Stack JavaScript Developer (Via BrightPath)', 'Jan 2022 - Present',
      'During my work at PixelForge Studios, I was responsible for translating different design mocks into responsive interfaces.',
    ].join('\n');

    const { profile } = reconstructProfileFromText(rawCv, { sourceType: 'pdf', fileName: 'sample-cv.pdf' });
    expect(profile.workExperience).toHaveLength(1);
    const onlyRole = profile.workExperience[0];
    expect(onlyRole?.role).toBe('Full-Stack JavaScript Developer (Via BrightPath)');
    expect(onlyRole?.startDate).toBe('Jan 2022');
    expect(onlyRole?.isCurrent).toBe(true);
    expect(onlyRole?.summary).toContain('During my work at PixelForge Studios, I was responsible for translating different design mocks into responsive interfaces.');
    expect(profile.workExperience.some((e) => /during my work/i.test(e.role))).toBe(false);
  });

  it('also keeps PDF-wrapped prose lines without trailing punctuation attached to the active role', () => {
    const wrappedCv = [
      'Alex Rivera', 'Experience', 'Full-Stack JavaScript Developer (Via BrightPath)', 'Jan 2022 - Present',
      'During my work at PixelForge Studios, I was responsible for translating different',
      'design mocks into responsive interfaces.',
    ].join('\n');

    const { profile } = reconstructProfileFromText(wrappedCv, { sourceType: 'pdf', fileName: 'wrapped-cv.pdf' });
    expect(profile.workExperience).toHaveLength(1);
    const onlyRole = profile.workExperience[0];
    expect(onlyRole?.role).toBe('Full-Stack JavaScript Developer (Via BrightPath)');
    expect(onlyRole?.company).not.toContain('PixelForge Studios');
    expect(onlyRole?.summary).toContain('During my work at PixelForge Studios');
    expect(onlyRole?.summary).toContain('design mocks into responsive interfaces.');
  });

  it('rejects prose sentences as dateless role lines while accepting real concise headings', () => {
    const prose = 'During my work at PixelForge Studios, I was responsible for translating different';
    expect(isLikelyProseSentence(prose)).toBe(true);
    expect(isPlausibleDatelessRoleLine(prose)).toBe(false);
    expect(isPlausibleDatelessRoleLine('Senior Frontend Engineer at Acme Corp')).toBe(true);
  });
});

describe('Smart Profile Coach Suspicious-Split Detection & 1-Click Merge', () => {
  it('flags an already-broken saved entry as suspicious-split and merges it cleanly into the previous role', () => {
    const profile = CareerProfileSchema.parse({
      personalDetails: { fullName: 'Alex Rivera', email: 'alex@example.com', location: 'Amsterdam' },
      headline: 'Full-Stack JavaScript Developer',
      summary: 'Experienced developer building responsive web interfaces and reliable APIs.',
      workExperience: [
        {
          id: 'exp-real', role: 'Full-Stack JavaScript Developer (Via BrightPath)', company: 'BrightPath',
          startDate: '2022-01', endDate: 'Present', isCurrent: true,
          summary: '', highlights: [], technologies: ['JavaScript', 'React'],
        },
        {
          id: 'exp-broken', role: 'During my work',
          company: 'PixelForge Studios, I was responsible for translating different',
          startDate: '', endDate: '', isCurrent: false,
          summary: 'design mocks into responsive interfaces.', highlights: [], technologies: ['TypeScript'],
        },
      ],
    });

    const [realExp, brokenExp] = profile.workExperience;
    expect(realExp ? isSuspiciousProseExperience(realExp) : true).toBe(false);
    expect(brokenExp ? isSuspiciousProseExperience(brokenExp) : false).toBe(true);

    const splitItem = analyzeProfileCoachItems(profile).find((i) => i.kind === 'suspicious-split');
    expect(splitItem?.severity).toBe('error');
    expect(splitItem?.expId).toBe('exp-broken');
    expect(splitItem?.previousExpId).toBe('exp-real');

    const merged = mergeExperienceIntoPrevious(profile, 'exp-broken');
    expect(merged.workExperience).toHaveLength(1);
    expect(merged.workExperience[0]?.id).toBe('exp-real');
    expect(merged.workExperience[0]?.summary).toContain('During my work');
    expect(merged.workExperience[0]?.summary).toContain('PixelForge Studios');
    expect(merged.workExperience[0]?.summary).toContain('design mocks into responsive interfaces.');
    expect(merged.workExperience[0]?.technologies).toEqual(['JavaScript', 'React', 'TypeScript']);
    expect(analyzeProfileCoachItems(merged).some((i) => i.kind === 'suspicious-split')).toBe(false);
  });
});

describe('POST /api/profile/coach API Integration & Security', () => {
  it('rejects unauthenticated requests with 401 and invalid actions with 400', async () => {
    const app = createApp();
    const unauthRes = await app.request('http://localhost/api/profile/coach', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'draft-summary', locale: 'en' }),
    });
    expect(unauthRes.status).toBe(401);
    const cookie = await getDemoCookie(app);
    const invalidRes = await app.request('http://localhost/api/profile/coach', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ action: 'unknown-action', locale: 'en' }),
    });
    expect(invalidRes.status).toBe(400);
  });

  it('returns localized fact-safe coaching for all four actions in en and es via local engine', async () => {
    const app = createApp();
    const cookie = await getDemoCookie(app);
    const postCoach = async (payload: Record<string, unknown>): Promise<ProfileCoachResponse> => {
      const res = await app.request('http://localhost/api/profile/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify(payload),
      });
      expect(res.status).toBe(200);
      return (await res.json()) as ProfileCoachResponse;
    };

    const rolePayload = {
      action: 'suggest-role-bullets', role: 'Full-Stack JavaScript Developer',
      company: 'PixelForge Studios', technologies: ['React', 'TypeScript'],
    };
    const roleEn = await postCoach({ ...rolePayload, locale: 'en' });
    const roleEs = await postCoach({ ...rolePayload, locale: 'es' });
    expect(roleEn.mode).toBe('smart-local');
    expect(roleEn.questions.length).toBeGreaterThan(0);
    expect(roleEn.suggestions.some((s) => s.includes('[add metric]'))).toBe(true);
    expect(roleEs.mode).toBe('smart-local');
    expect(roleEs.guidance).not.toBe(roleEn.guidance);
    expect(roleEs.suggestions.some((s) => s.includes('[añadir métrica]'))).toBe(true);

    const summaryEs = await postCoach({
      action: 'draft-summary', locale: 'es', role: 'Frontend Engineer',
      company: 'BrightPath', technologies: ['TypeScript', 'React'],
      profileSnapshot: { headline: '', summary: '', skills: ['TypeScript', 'React'] },
    });
    expect(summaryEs.mode).toBe('smart-local');
    expect(summaryEs.suggestions.length).toBeGreaterThan(0);
    expect(summaryEs.suggestedHeadline).toContain('Frontend Engineer');

    const skillsEn = await postCoach({
      action: 'suggest-skills', locale: 'en',
      existingSummary: 'Built responsive web apps with TypeScript, React, and Playwright.',
      profileSnapshot: { skills: ['HTML'] },
    });
    expect(skillsEn.mode).toBe('smart-local');
    expect(skillsEn.suggestions).toEqual(expect.arrayContaining(['TypeScript', 'React', 'Playwright']));
    expect(skillsEn.suggestions).not.toContain('HTML');

    const polishEn = await postCoach({
      action: 'polish-bullet', locale: 'en',
      bulletText: 'responsible for translating design mocks into responsive interfaces',
    });
    const polishEs = await postCoach({
      action: 'polish-bullet', locale: 'es',
      bulletText: 'fui responsable de traducir diseños en interfaces responsivas',
    });
    expect(polishEn.mode).toBe('smart-local');
    expect(polishEn.suggestions[0]).toMatch(/^Delivered /);
    expect(polishEn.suggestions.some((s) => s.includes('[add metric]'))).toBe(true);
    expect(polishEs.suggestions[0]).toMatch(/^Lideré y entregué /);
    expect(polishEs.suggestions.some((s) => s.includes('[añadir métrica]'))).toBe(true);
  });
});
