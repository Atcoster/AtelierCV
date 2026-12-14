import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';
import {
  CLIP_PAYLOAD_TYPE,
  CLIP_STORAGE_KEY,
  MAX_CLIP_TEXT_CHARS,
  buildLinkedInBookmarkletHref,
  isAllowedClipOrigin,
  isValidLinkedInProfileUrl,
  parseClipperPayload,
} from '@/lib/parsers/linkedin/clipper-protocol';
import { cleanLinkedInArtifacts, dedupeInlineLinkedInDoubling } from '@/lib/parsers/linkedin/text-utils';
import { parseLinkedInText } from '@/lib/parsers/linkedin-parser';
import { hashPassword } from '@/lib/auth/password';
import { closeDb, getDb } from '@/lib/db/client';
import { usersRepo } from '@/lib/db/repositories';
import { createApp } from '@/server/app';

describe('LinkedIn Browser Clipper Protocol & API Integration', () => {
  let tmpDir: string;
  let savedDbPath: string | undefined;
  let cookie = '';
  const suffix = Date.now();
  const userEmail = `clipper-${suffix}@example.com`;

  beforeAll(async () => {
    closeDb();
    savedDbPath = process.env.ATELIER_DB_PATH;
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ateliercv-clipper-'));
    process.env.ATELIER_DB_PATH = path.join(tmpDir, 'test.db');
    process.env.STORAGE_DIR = path.join(tmpDir, 'storage');
    process.env.AUTH_MODE = 'accounts';
    process.env.SESSION_SECRET = 'clipper-test-secret-material-at-least-32-chars';
    process.env.APP_ENCRYPTION_KEY = 'clipper-test-encrypt-material-at-least-32-chars';

    getDb();
    usersRepo.create({
      email: userEmail,
      name: 'Clipper User',
      passwordHash: hashPassword('StrongPass!23'),
    });

    const app = createApp();
    const loginRes = await app.request('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userEmail, password: 'StrongPass!23' }),
    });
    cookie = (loginRes.headers.get('Set-Cookie') ?? '').split(';')[0] ?? '';
  });

  afterAll(() => {
    closeDb();
    if (savedDbPath === undefined) delete process.env.ATELIER_DB_PATH;
    else process.env.ATELIER_DB_PATH = savedDbPath;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('strictly allows only LinkedIn HTTPS origins or matching AtelierCV appOrigin', () => {
    const appOrigin = 'http://localhost:3000';
    expect(isAllowedClipOrigin('https://www.linkedin.com', appOrigin)).toBe(true);
    expect(isAllowedClipOrigin('https://es.linkedin.com', appOrigin)).toBe(true);
    expect(isAllowedClipOrigin('https://linkedin.com', appOrigin)).toBe(true);
    expect(isAllowedClipOrigin(appOrigin, appOrigin)).toBe(true);

    expect(isAllowedClipOrigin('http://www.linkedin.com', appOrigin)).toBe(false);
    expect(isAllowedClipOrigin('https://evil-linkedin.com', appOrigin)).toBe(false);
    expect(isAllowedClipOrigin('https://linkedin.com.attacker.example', appOrigin)).toBe(false);
    expect(isAllowedClipOrigin('', appOrigin)).toBe(false);
  });

  it('validates & clamps clipper payloads while stripping non-LinkedIn sourceUrl values', () => {
    expect(parseClipperPayload(null)).toBeNull();
    expect(parseClipperPayload({ type: 'OTHER', text: 'Enough text here to pass length checks easily.' })).toBeNull();
    expect(parseClipperPayload({ type: CLIP_PAYLOAD_TYPE, text: 'Too short' })).toBeNull();

    const oversized = `${'Experienced Lead Engineer '.repeat(3000)}`;
    const parsedOversized = parseClipperPayload({
      type: CLIP_PAYLOAD_TYPE,
      text: oversized,
      sourceUrl: 'https://www.linkedin.com/in/elena-vance/',
    });
    expect(parsedOversized).not.toBeNull();
    expect(parsedOversized!.text.length).toBeLessThanOrEqual(MAX_CLIP_TEXT_CHARS);
    expect(parsedOversized!.sourceUrl).toBe('https://www.linkedin.com/in/elena-vance/');

    const strippedSource = parseClipperPayload({
      type: CLIP_PAYLOAD_TYPE,
      text: 'Elena Vance\nStaff Systems Engineer at Helvetia Cloud Systems\nBuilt design systems.',
      sourceUrl: 'https://evil.example/in/spoof',
      photoDataUrl: 'data:image/svg+xml;base64,PHN2Zy8+',
      contactHints: {
        email: 'elena@example.com',
        phone: '+31 6 12345678',
        website: 'javascript:alert(1)',
        githubUrl: 'https://github.com/elenavance',
        links: [{ label: 'Portfolio', url: 'https://elena.design' }],
      },
      heroHints: {
        fullName: 'Elena Vance',
        headline: 'Principal Systems Designer',
        location: 'Zurich, Switzerland',
      },
    });
    expect(strippedSource?.sourceUrl).toBeUndefined();
    expect(strippedSource?.photoDataUrl).toBeUndefined();
    expect(strippedSource?.contactHints?.website).toBeUndefined();
    expect(strippedSource?.contactHints?.email).toBe('elena@example.com');
    expect(strippedSource?.contactHints?.githubUrl).toBe('https://github.com/elenavance');
    expect(strippedSource?.heroHints?.fullName).toBe('Elena Vance');
    expect(strippedSource?.heroHints?.location).toBe('Zurich, Switzerland');

    const validPhoto = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
    const acceptedPhotoPayload = parseClipperPayload({
      type: CLIP_PAYLOAD_TYPE,
      text: 'Elena Vance\nStaff Systems Engineer at Helvetia Cloud Systems\nBuilt design systems.',
      photoDataUrl: validPhoto,
    });
    expect(acceptedPhotoPayload?.photoDataUrl).toBe(validPhoto);
    expect(isValidLinkedInProfileUrl('https://nl.linkedin.com/in/jan-de-vries')).toBe(true);
    expect(isValidLinkedInProfileUrl('https://evil.example/in/fake')).toBe(false);
  });

  it('generates a bound bookmarklet URL and rejects non-HTTP origins', () => {
    const href = buildLinkedInBookmarkletHref('http://localhost:3000');
    expect(href.startsWith('javascript:')).toBe(true);
    expect(href).toContain('http://localhost:3000');
    expect(href).toContain('ATELIER_CLIP_PAYLOAD');

    expect(() => buildLinkedInBookmarkletHref('javascript:alert(1)')).toThrow();
    expect(() => buildLinkedInBookmarkletHref('not-a-url')).toThrow();
  });

  it('preserves verified sourceUrl, heroHints, contactHints, and raster photoDataUrl when importing via POST /api/import/linkedin', async () => {
    const app = createApp();
    const validPhoto = 'data:image/png;base64,iVBORw0KGgo=';
    const res = await app.request('http://localhost/api/import/linkedin', {
      method: 'POST',
      headers: {
        Cookie: cookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        mode: 'text',
        sourceUrl: 'https://www.linkedin.com/in/elena-vance',
        photoDataUrl: validPhoto,
        heroHints: {
          fullName: 'Elena Vance',
          headline: 'Principal Product Systems Designer',
          location: 'Zurich, Switzerland',
        },
        contactHints: {
          email: 'elena@helvetia.dev',
          phone: '+41 44 580 19 40',
          website: 'https://elena.design',
          githubUrl: 'https://github.com/elenavance',
        },
        text: `Experience
Staff Design Engineer at Helvetia Cloud Systems
Apr 2022 - Present
- Built WCAG 2.1 AA component library in React and TypeScript reducing UI bugs by 44%.`,
      }),
    });

    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      status: string;
      profile: {
        headline: string;
        personalDetails: {
          fullName: string;
          location: string;
          email: string;
          phone: string;
          website: string;
          githubUrl: string;
          linkedinUrl: string;
          photoConfig: { dataUrl: string | null };
        };
        workExperience: Array<{ company: string }>;
      };
    };
    expect(data.status).toBe('ok');
    expect(data.profile.personalDetails.fullName).toBe('Elena Vance');
    expect(data.profile.personalDetails.location).toBe('Zurich, Switzerland');
    expect(data.profile.headline).toBe('Principal Product Systems Designer');
    expect(data.profile.personalDetails.linkedinUrl).toBe('https://www.linkedin.com/in/elena-vance');
    expect(data.profile.personalDetails.email).toBe('elena@helvetia.dev');
    expect(data.profile.personalDetails.phone).toBe('+41 44 580 19 40');
    expect(data.profile.personalDetails.website).toBe('https://elena.design');
    expect(data.profile.personalDetails.githubUrl).toBe('https://github.com/elenavance');
    expect(data.profile.personalDetails.photoConfig.dataUrl).toBe(validPhoto);
    expect(data.profile.workExperience.length).toBeGreaterThan(0);
  });

  it('collapses LinkedIn visually-hidden doubled text and extracts sections cleanly', () => {
    expect(dedupeInlineLinkedInDoubling('ExperienceExperience')).toBe('Experience');
    expect(dedupeInlineLinkedInDoubling('EducaciónEducación')).toBe('Educación');
    expect(dedupeInlineLinkedInDoubling('Software EngineerSoftware Engineer')).toBe('Software Engineer');
    expect(dedupeInlineLinkedInDoubling('2020')).toBe('2020');
    expect(dedupeInlineLinkedInDoubling('1919')).toBe('1919');

    const doubledRaw = [
      'Alex Rivera',
      'Senior Frontend EngineerSenior Frontend Engineer',
      'SummarySummary',
      'Building accessible web studios for 8+ years.',
      'ExperienceExperience',
      'Senior Frontend Engineer · Full-time',
      'Northwind Digital',
      'Apr 2019 - Dec 2025',
      'EducationEducation',
      'Delft Institute of Applied Sciences',
      'Bachelor of Applied Science, Software Engineering (2014 - 2018)',
      'SkillsSkills',
      'TypeScript · React · Node.js',
      'LanguagesLanguages',
      'English (Professional Working), Spanish (Native)',
    ].join('\n');

    const cleaned = cleanLinkedInArtifacts(doubledRaw);
    expect(cleaned).not.toContain('ExperienceExperience');
    const parsed = parseLinkedInText(doubledRaw);
    expect(parsed.profile?.summary).toContain('accessible web studios');
    expect(parsed.profile?.workExperience.length).toBeGreaterThan(0);
    expect(parsed.profile?.education.length).toBeGreaterThan(0);
    expect(parsed.profile?.skills.length).toBeGreaterThanOrEqual(3);
    expect(parsed.profile?.languages.length).toBeGreaterThanOrEqual(2);

    const multilingualLangs = parseLinkedInText([
      'Elena Vance',
      'Languages',
      'Spanish',
      'Competencia bilingüe o nativa',
      'English',
      'Competencia básica profesional',
      'Dutch',
      'Beperkte werkvaardigheid',
    ].join('\n'));
    expect(multilingualLangs.profile?.languages).toHaveLength(3);
    expect(multilingualLangs.profile?.languages[1]?.proficiency).toBe('Professional Working');
    expect(multilingualLangs.profile?.languages[2]?.proficiency).toBe('Limited Working');

    const withPresentAndDupSummary = parseLinkedInText([
      'Alex Rivera',
      'Summary',
      'I am a Software Engineer with over 8 years of experience building scalable apps... more',
      'I am a Software Engineer with over 8 years of experience building scalable apps',
      'Experience',
      'Career break',
      'Personal goal pursuit',
      'Jan 2026 - Present',
      'Present',
      'Netherlands',
    ].join('\n'));
    expect(withPresentAndDupSummary.profile?.summary).toBe(
      'I am a Software Engineer with over 8 years of experience building scalable apps',
    );
    expect(withPresentAndDupSummary.profile?.workExperience[0]?.summary).not.toBe('Present');
    expect(withPresentAndDupSummary.profile?.workExperience[0]?.summary).toBe('');
  });

  it('ships valid MV3 extension files delegating tab delivery to background.js service worker', () => {
    const extDir = path.resolve(process.cwd(), 'extensions', 'ateliercv-linkedin-clipper');
    const manifest = JSON.parse(
      fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8'),
    ) as {
      manifest_version: number;
      version: string;
      icons?: Record<string, string>;
      permissions: string[];
      host_permissions?: string[];
      optional_host_permissions?: string[];
      background?: { service_worker?: string };
      action?: { default_icon?: Record<string, string> };
    };

    const rootPkg = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8'),
    ) as { version: string };

    expect(manifest.manifest_version).toBe(3);
    expect(manifest.version).toBe(rootPkg.version);
    expect(manifest.permissions).toEqual(expect.arrayContaining(['activeTab', 'scripting', 'storage']));
    expect(manifest.host_permissions).toEqual(
      expect.arrayContaining(['https://*.linkedin.com/*', 'https://media.licdn.com/*']),
    );
    expect(manifest.optional_host_permissions).toContain('https://*/*');
    expect(manifest.background?.service_worker).toBe('background.js');

    for (const size of ['16', '32', '48', '128']) {
      const iconRel = manifest.icons?.[size];
      const actionIconRel = manifest.action?.default_icon?.[size];
      expect(iconRel).toBe(`icons/icon-${size}.png`);
      expect(actionIconRel).toBe(`icons/icon-${size}.png`);
      expect(fs.existsSync(path.join(extDir, iconRel!))).toBe(true);
    }

    const bgSrc = fs.readFileSync(path.join(extDir, 'background.js'), 'utf8');
    const popupSrc = fs.readFileSync(path.join(extDir, 'popup.js'), 'utf8');
    const extractSrc = fs.readFileSync(path.join(extDir, 'extract.js'), 'utf8');
    const extractDetailSrc = fs.readFileSync(path.join(extDir, 'extract-detail.js'), 'utf8');

    expect(bgSrc).toContain(CLIP_PAYLOAD_TYPE);
    expect(bgSrc).toContain(CLIP_STORAGE_KEY);
    expect(bgSrc).toContain('toOriginMatchPattern');
    expect(bgSrc).not.toContain('`${cleanOrigin}/profile*`');
    expect(bgSrc).toContain('chrome.tabs.get');
    expect(bgSrc).toContain('changeInfo.url');
    expect(bgSrc).toContain('DEEP_CLIP_PROFILE');
    expect(bgSrc).toContain('chrome.tabs.remove');
    expect(bgSrc).toContain('heroHints');
    expect(bgSrc).toContain('incomingLen >= existingLen');
    expect(bgSrc).toContain('extraScreenBlocks');
    expect(popupSrc).toContain('DEEP_CLIP_PROFILE');
    expect(popupSrc).toContain('CLIP_PROGRESS');
    expect(popupSrc).toContain('deep-mode');
    expect(popupSrc).toContain('toOriginMatchPattern');
    expect(extractSrc).toContain('ASIDE');
    expect(extractSrc).toContain('.visually-hidden');
    expect(extractSrc).toContain('detailTargets');
    expect(extractSrc).toContain('photoSrcUrl');
    expect(extractSrc).toContain('heroHints');
    expect(extractSrc).toContain('inlineContact');
    expect(extractSrc).toContain('profile-card');
    expect(extractSrc).toContain('extraScreenBlocks');
    expect(extractSrc).toContain('stableBottomHits');
    expect(extractSrc).toContain('getComputedStyle');
    expect(extractSrc).toContain('expandable-text-button');
    expect(extractSrc).toContain('clickVisibleExpandButtons');
    expect(extractSrc).toContain('parseScreenTopToBottom');
    expect(extractDetailSrc).toContain('/overlay/contact-info');
    expect(extractDetailSrc).toContain('.visually-hidden');
    expect(extractDetailSrc).toContain('pvs-list__paged-list-item');
    expect(extractDetailSrc).toContain('trim().length >= 3');
    expect(extractDetailSrc).toContain('getComputedStyle');
    expect(extractDetailSrc).toContain('show more results');
    expect(extractDetailSrc).toContain('expandable-text-button');
    expect(extractDetailSrc).not.toContain('innerText || \'\').trim().length > 100');

    const receiverSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/profile/workspace/use-linkedin-clip-receiver.ts'),
      'utf8',
    );
    const cleanupMatch = receiverSrc.match(/return \(\) => \{([\s\S]*?)\n\s*\};\n\s*\}, \[\]\);/);
    expect(cleanupMatch?.[1]).toBeDefined();
    expect(cleanupMatch?.[1]).not.toContain('abort');
    expect(receiverSrc).toContain('cancelClipImport');
  });
});
