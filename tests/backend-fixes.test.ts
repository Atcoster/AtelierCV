import dns from 'node:dns/promises';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import JSZip from 'jszip';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { closeDb, getDb } from '@/lib/db/client';
import {
  applicationsRepo,
  assetsRepo,
  jobAnalysesRepo,
  profilesRepo,
  settingsRepo,
  usersRepo,
} from '@/lib/db/repositories';
import { SESSION_COOKIE_NAME, createPrintToken, hashPassword } from '@/lib/auth';
import {
  exportCoverLetterToDocx,
  exportCvToDocx,
  renderCoverLetterWithPdfLib,
  renderCvWithPdfLib,
  sanitizePdfAscii,
} from '@/lib/export';
import {
  importLinkedInUrl,
  parseDocumentBuffer,
  parseLinkedInText,
  parseLinkedInZip,
  reconstructProfileFromText,
} from '@/lib/parsers';
import { analyzeVacancy, analyzeCompanyWebsite } from '@/lib/intelligence';
import { generateStructuredJson, redactPiiForExternalLlm, verifyFactualIntegrity } from '@/lib/ai';
import { evaluateAtsCompatibility } from '@/lib/ats';
import { SAMPLE_DEMO_PROFILE, applyTemplateToDesign } from '@/lib/templates';
import { GET as getHealth } from '@/server/api/health/route';
import { POST as postDemo } from '@/server/api/auth/demo/route';
import { GET as getAvatar } from '@/server/api/assets/avatar/route';
import { PUT as putProfile, GET as getProfile } from '@/server/api/profile/route';
import { POST as postCv } from '@/server/api/cvs/route';
import { mockPinnedHttp } from './helpers/mock-http';
import { GET as getApplicationById } from '@/server/api/applications/[id]/route';
import { PATCH as patchSettings } from '@/server/api/settings/route';
import { runWithRequestContext } from '@/server/request-context';
import { getClientIp } from '@/server/route-helpers';
import {
  CareerProfileSchema,
  JobAnalysisPayloadSchema,
  JobAnalysisSchema,
  type CoverLetter,
  type CVDocument,
} from '@/types';
import { z } from 'zod';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-backend-fixes-'));
const dbPath = path.join(tempDir, 'backend-fixes.db');

let testUserId = '';
let testSessionCookie = '';
let savedDbPath: string | undefined;

function authedRequest(url: string, init: RequestInit = {}): Request {
  const headers = new Headers(init.headers);
  if (testSessionCookie) {
    headers.set('Cookie', `${SESSION_COOKIE_NAME}=${testSessionCookie}`);
  }
  return new Request(url, { ...init, headers });
}

beforeAll(() => {
  savedDbPath = process.env.ATELIER_DB_PATH;
  process.env.ATELIER_DB_PATH = dbPath;
  getDb();

  const user = usersRepo.create({
    email: 'backend-test@ateliercv.studio',
    name: 'Backend Tester',
    passwordHash: hashPassword('StrongPass123!'),
  });
  testUserId = user.id;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

afterAll(() => {
  closeDb();
  if (savedDbPath === undefined) {
    delete process.env.ATELIER_DB_PATH;
  } else {
    process.env.ATELIER_DB_PATH = savedDbPath;
  }
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('Phase 2 Backend, Exporter, Parser, AI & API Hardening', () => {
  it('folds European diacritics in pdf-lib sanitization and renders full CV & Cover Letter sections', async () => {
    const folded = sanitizePdfAscii('Łukasz Żółć — Čapek Švejk Ğüşİı');
    expect(folded).toContain('Lukasz Zólc');
    expect(folded).toContain('Capek Svejk');
    expect(folded).toContain('GüsIi');
    expect(folded).not.toMatch(/ {3,}/);

    const design = applyTemplateToDesign('editorial-classic');
    design.customSections = [
      {
        id: 'custom-awards',
        title: 'Custom Fellowships',
        placement: 'main',
        items: [
          {
            id: 'cf-1',
            heading: 'Design Systems Fellow',
            subheading: 'Zurich Guild',
            dateRange: '2024',
            description: 'Mentored editorial engineers.',
            bullets: ['Published typography benchmarks'],
          },
        ],
      },
      {
        id: 'custom-hidden',
        title: 'Hidden Section',
        placement: 'main',
        items: [
          {
            id: 'ch-1',
            heading: 'Secret Entry',
            subheading: '',
            dateRange: '',
            description: '',
            bullets: [],
          },
        ],
      },
    ];
    design.hiddenSections = ['custom:custom-hidden'];

    const cv: CVDocument = {
      id: 'cv-parity',
      userId: testUserId,
      title: 'Parity Test CV',
      targetRole: 'Staff Engineer',
      targetCompany: 'Atelier',
      templateId: 'editorial-classic',
      profileSnapshot: SAMPLE_DEMO_PROFILE,
      designConfig: design,
      atsReport: null,
      jobAnalysisId: null,
      isDemo: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const pdfBuf = await renderCvWithPdfLib(cv);
    expect(pdfBuf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(pdfBuf.length).toBeGreaterThan(2000);

    const docxBuf = await exportCvToDocx(cv);
    const docxZip = await JSZip.loadAsync(docxBuf);
    const xml = await docxZip.file('word/document.xml')!.async('string');
    expect(xml).toContain('github.com/elenavance');
    expect(xml).toContain('Swiss Civic Tech Initiative');
    expect(xml).toContain('Marcus Lindqvist');
    expect(xml).toContain('CUSTOM FELLOWSHIPS');
    expect(xml).not.toContain('Secret Entry');

    const letter: CoverLetter = {
      id: 'cl-parity',
      userId: testUserId,
      cvId: cv.id,
      jobAnalysisId: null,
      title: 'Atelier Cover Letter',
      recipientName: 'Hiring Lead',
      companyName: 'Atelier Systems',
      roleTitle: 'Principal Architect',
      tone: 'editorial',
      content: {
        senderName: 'Elena Vance',
        senderEmail: 'elena@example.com',
        senderPhone: '+41 44 580 19 40',
        senderLocation: 'Zurich',
        dateLine: 'Dec 7, 2026',
        recipientTitle: 'VP Engineering',
        salutation: 'Dear Hiring Lead,',
        openingParagraph: 'Opening.',
        bodyParagraphs: ['Body.'],
        closingParagraph: 'Closing.',
        signOff: 'Sincerely,',
        signatureName: 'Elena Vance',
      },
      isDemo: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const clDocx = await exportCoverLetterToDocx(letter, design);
    const clXml = await (await JSZip.loadAsync(clDocx)).file('word/document.xml')!.async('string');
    expect(clXml).toContain('Re: Principal Architect');

    const clPdf = await renderCoverLetterWithPdfLib(letter, design);
    expect(clPdf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
  });

  it('extracts text from pdf-lib compressed streams even when pdf-parse fails', async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const page = doc.addPage([595, 842]);
    page.drawText('Marek Kowalski', { x: 48, y: 780, size: 14, font });
    page.drawText('Staff Backend Engineer at Helvetia Cloud', { x: 48, y: 755, size: 11, font });
    page.drawText('Skills: TypeScript, Node.js, PostgreSQL, Docker', { x: 48, y: 730, size: 11, font });
    const pdfBuf = Buffer.from(await doc.save());

    // Even if we also test stream extraction directly on a pdf-lib PDF where pdf-parse throws,
    // verify parseDocumentBuffer recovers text cleanly.
    const parsed = await parseDocumentBuffer({
      buffer: pdfBuf,
      fileName: 'marek-cv.pdf',
      mimeType: 'application/pdf',
    });
    expect(parsed.isLikelyScanned).toBe(false);
    expect(parsed.rawText).toContain('Marek Kowalski');
    expect(parsed.rawText).toContain('Helvetia Cloud');
  });

  it('handles multi-line quoted CSVs, strict LinkedIn host checks, and non-destructive artifact cleaning', async () => {
    await expect(importLinkedInUrl('https://evillinkedin.com/in/test')).rejects.toThrow(
      /valid LinkedIn profile URL/i,
    );

    const zip = new JSZip();
    zip.file(
      'Profile.csv',
      'First Name,Last Name,Headline,Summary\nElena,Vance,"Staff\nEngineer","Built systems for 8 years across Europe"\n',
    );
    zip.file(
      'Positions.csv',
      'Company Name,Title,Description,Started On,Finished On\nHelvetia Cloud,Staff Engineer,"Led UI platform.\nCut defects by 44%.",Apr 2022,\n',
    );
    const zipBuf = await zip.generateAsync({ type: 'nodebuffer' });
    const res = await parseLinkedInZip(zipBuf, 'Archive.zip');
    expect(res.status).toBe('ok');
    expect(res.profile?.personalDetails.fullName).toBe('Elena Vance');
    expect(res.profile?.headline).toContain('Staff');
    expect(res.profile?.summary).toContain('8 years');

    const textRes = parseLinkedInText(
      'Elena Vance\nSummary\nEngineering leader with 8 years of Experience building platforms.\n',
    );
    expect(textRes.profile?.summary).toContain('8 years');
  });

  it('reconstructs DD.MM.YYYY dates, Educator at Org volunteer entries, Company - Role headers, and rejects date-like phones', () => {
    const raw = [
      'Clara Novotna',
      'clara.novotna@example.cz | +420 777 123 456',
      'Experience',
      'Northlight Labs - Senior Software Engineer | 01.03.2021 - Present',
      '- Shipped real-time billing APIs.',
      'Volunteer',
      'Educator at Civic Code Academy | 01.05.2020 - 15.11.2022',
    ].join('\n');

    const { profile } = reconstructProfileFromText(raw, { sourceType: 'manual' });
    expect(profile.personalDetails.phone).toBe('+420 777 123 456');
    expect(profile.workExperience[0]?.company).toBe('Northlight Labs');
    expect(profile.workExperience[0]?.role).toBe('Senior Software Engineer');
    expect(profile.workExperience[0]?.startDate).toBe('01.03.2021');
    expect(profile.volunteer[0]?.role).toBe('Educator');
    expect(profile.volunteer[0]?.organization).toBe('Civic Code Academy');

    const dateOnlyRaw = 'Alex Kim\nalex@example.com\nExperience\nEngineer | Acme | 12.04.2021 - 01.05.2023';
    const { profile: noPhoneProfile } = reconstructProfileFromText(dateOnlyRaw);
    expect(noPhoneProfile.personalDetails.phone).toBe('');
  });

  it('matches C#, .NET, C++, Node.js in vacancy analyzer and fetches same-origin CSS in company analyzer', async () => {
    const vacancy = await analyzeVacancy({
      jobTitle: 'Backend Platform Engineer',
      companyName: 'Alpine',
      jobDescription:
        'We build high-throughput APIs in C#, .NET, C++, and Node.js. Nice to have: C# microservices.',
    });
    expect(vacancy.technicalRequirements).toEqual(
      expect.arrayContaining(['C#', '.NET', 'C++', 'Node.js']),
    );

    vi.spyOn(dns, 'lookup').mockImplementation(
      (async () => [{ address: '93.184.216.34', family: 4 }]) as unknown as typeof dns.lookup,
    );
    mockPinnedHttp((urlStr) => {
      if (urlStr.endsWith('/styles/brand.css')) {
        return {
          status: 200,
          headers: { 'Content-Type': 'text/css' },
          body: ':root { --brand-primary: #1B4332; } body { font-family: "Newsreader", serif; color: #D97706; }',
        };
      }
      return {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
        body: '<html><head><title>Example Studio</title><meta name="description" content="Editorial systems"><link rel="stylesheet" href="/styles/brand.css"></head><body>Open-source tools</body></html>',
      };
    });

    const company = await analyzeCompanyWebsite({
      companyName: 'Example Studio',
      companyUrl: 'https://example.com',
    });
    expect(company.visualHints.extractedHexTokens).toContain('#1B4332');
    expect(company.visualHints.fontFamilyHints).toContain('Newsreader');
  });

  it('enforces privacyRedactPii, sends Gemini key in x-goog-api-key header, and hardens factual guard & ATS', async () => {
    const redacted = redactPiiForExternalLlm(
      'Name: Elena Vance\nEmail: elena.vance@example.studio\nPhone: +41 44 580 19 40\nAddress: 42 Bahnhofstrasse Street\nElena Vance built systems.',
      {
        fullName: 'Elena Vance',
        email: 'elena.vance@example.studio',
        phone: '+41 44 580 19 40',
      },
    );
    expect(redacted).not.toContain('Elena Vance');
    expect(redacted).not.toContain('elena.vance@example.studio');
    expect(redacted).not.toContain('+41 44 580 19 40');
    expect(redacted).not.toContain('Bahnhofstrasse Street');

    settingsRepo.update(testUserId, {
      aiProvider: 'gemini',
      geminiKey: 'AIzaTestGeminiKey1234567890',
      privacyRedactPii: true,
    });

    const capturedCalls: Array<{ url: string; headers: Record<string, string>; body: string }> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
        capturedCalls.push({
          url: url.toString(),
          headers: (init?.headers ?? {}) as Record<string, string>,
          body: String(init?.body ?? ''),
        });
        return new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [{ text: JSON.stringify({ note: 'Written for [CANDIDATE_NAME]' }) }],
                },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }),
    );

    const aiRes = await generateStructuredJson({
      userId: testUserId,
      systemPrompt: 'Generate summary.',
      userPrompt: 'Name: Elena Vance\nEmail: elena.vance@example.studio\nExperience at Helvetia',
      schema: z.object({ note: z.string() }),
      piiContext: { fullName: 'Elena Vance', email: 'elena.vance@example.studio' },
      deterministicBuilder: () => ({ note: 'fallback' }),
    });

    expect(aiRes.mode).toBe('llm');
    expect(aiRes.data.note).toBe('Written for Elena Vance');
    expect(capturedCalls[0]?.url).not.toContain('key=');
    expect(capturedCalls[0]?.headers['x-goog-api-key']).toBe('AIzaTestGeminiKey1234567890');
    expect(capturedCalls[0]?.body).not.toContain('Elena Vance');
    expect(capturedCalls[0]?.body).not.toContain('elena.vance@example.studio');

    // Factual guard: 'trust' in profile should NOT satisfy 'Rust', and 'at React Conf' should NOT trigger employer warning
    const profileWithTrust = CareerProfileSchema.parse({
      ...SAMPLE_DEMO_PROFILE,
      summary: `${SAMPLE_DEMO_PROFILE.summary} Built high trust financial workflows.`,
    });
    const rustReport = verifyFactualIntegrity({
      generatedText: 'Spoke at React Conf and built Rust services.',
      profile: profileWithTrust,
    });
    expect(rustReport.factualWarnings.some((w) => w.includes('"Rust"'))).toBe(true);
    expect(rustReport.factualWarnings.some((w) => w.includes('React Conf'))).toBe(false);

    // ATS analyzer: generic single word overlap must NOT match multi-word keyword
    const job = JobAnalysisSchema.parse({
      id: 'j-ats',
      userId: testUserId,
      jobTitle: 'Staff Engineer',
      companyName: 'TestCo',
      sourceUrl: null,
      rawDescription: 'Needs Kubernetes Cluster Administration',
      analysis: {
        mustHaveSkills: ['Kubernetes Cluster Administration'],
        niceToHaveSkills: [],
        keywords: ['Swiss Civic Tech'],
        requirements: [],
      },
      companyIntel: null,
      designRecommendation: null,
      isDemo: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    const ats = evaluateAtsCompatibility({
      profile: SAMPLE_DEMO_PROFILE,
      designConfig: applyTemplateToDesign('editorial-classic'),
      jobAnalysis: job,
    });
    expect(ats.report.missingKeywords).toContain('Kubernetes Cluster Administration');
    // Volunteer section ("Swiss Civic Tech Initiative") IS now indexed!
    expect(ats.report.matchedKeywords).toContain('Swiss Civic Tech');
  });

  it('serves /api/health, isolates demo sessions, guards getClientIp, verifies avatar print tokens, and protects PUT /api/profile', async () => {
    const healthRes = await getHealth();
    expect(healthRes.status).toBe(200);
    const healthJson = (await healthRes.json()) as { status: string };
    expect(healthJson.status).toBe('ok');

    // getClientIp ignores spoofed X-Forwarded-For unless TRUST_PROXY_HOPS > 0
    delete process.env.TRUST_PROXY_HOPS;
    const spoofReq = new Request('http://localhost/api/auth/login', {
      headers: { 'x-forwarded-for': '203.0.113.5, 198.51.100.9' },
    });
    expect(getClientIp(spoofReq)).toBe('local');
    process.env.TRUST_PROXY_HOPS = '1';
    expect(getClientIp(spoofReq)).toBe('198.51.100.9');
    delete process.env.TRUST_PROXY_HOPS;

    // Demo endpoint creates distinct ephemeral users
    const demoReq1 = new Request('http://localhost/api/auth/demo', { method: 'POST' });
    const demoRes1 = await runWithRequestContext(demoReq1, () => postDemo(demoReq1));
    const demoJson1 = (await demoRes1.json()) as { user: { id: string }; isEphemeral: boolean };
    const demoReq2 = new Request('http://localhost/api/auth/demo', { method: 'POST' });
    const demoRes2 = await runWithRequestContext(demoReq2, () => postDemo(demoReq2));
    const demoJson2 = (await demoRes2.json()) as { user: { id: string }; isEphemeral: boolean };
    expect(demoJson1.isEphemeral).toBe(true);
    expect(demoJson1.user.id).not.toBe(demoJson2.user.id);

    // Avatar print token allows GET /api/assets/avatar without cookie session
    const userDir = path.resolve(process.cwd(), 'data', 'uploads', testUserId);
    fs.mkdirSync(userDir, { recursive: true });
    try {
      const fakePng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
      const assetPath = path.join(userDir, 'avatar-test.png');
      fs.writeFileSync(assetPath, fakePng);
      const asset = assetsRepo.create(testUserId, {
        id: 'avatar-test-id',
        kind: 'profile-photo',
        originalName: 'avatar-test.png',
        mimeType: 'image/png',
        sizeBytes: fakePng.length,
        sha256: 'deadbeef',
        storagePath: assetPath,
      });
      const token = createPrintToken({
        resourceType: 'avatar',
        resourceId: asset.id,
        userId: testUserId,
      });

      const unauthAvatarReq = new Request(`http://localhost/api/assets/avatar?id=${asset.id}`);
      const unauthAvatar = await runWithRequestContext(unauthAvatarReq, () =>
        getAvatar(unauthAvatarReq),
      );
      expect(unauthAvatar.status).toBe(401);

      const tokenAvatarReq = new Request(
        `http://localhost/api/assets/avatar?id=${asset.id}&token=${encodeURIComponent(token)}`,
      );
      const tokenAvatar = await runWithRequestContext(tokenAvatarReq, () =>
        getAvatar(tokenAvatarReq),
      );
      expect(tokenAvatar.status).toBe(200);
      expect(Buffer.from(await tokenAvatar.arrayBuffer())).toEqual(fakePng);
    } finally {
      fs.rmSync(userDir, { recursive: true, force: true });
    }

    // PUT /api/profile rejects { profile: ... } wrapper and empty {} without wiping saved data
    const session = await import('@/lib/auth').then(async (m) => {
      const { sessionsRepo } = await import('@/lib/db/repositories');
      const rawTok = 'test-session-token-backend';
      sessionsRepo.create(testUserId, rawTok, 1);
      return m.packSignedSessionCookie(rawTok);
    });
    testSessionCookie = session;

    profilesRepo.upsert(testUserId, SAMPLE_DEMO_PROFILE);
    const wrappedPutReq = authedRequest('http://localhost/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile: SAMPLE_DEMO_PROFILE }),
    });
    const wrappedPut = await runWithRequestContext(wrappedPutReq, () => putProfile(wrappedPutReq));
    expect(wrappedPut.status).toBe(400);

    const emptyPutReq = authedRequest('http://localhost/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const emptyPut = await runWithRequestContext(emptyPutReq, () => putProfile(emptyPutReq));
    expect(emptyPut.status).toBe(400);

    const getProfileReq = authedRequest('http://localhost/api/profile');
    const fetched = await runWithRequestContext(getProfileReq, () => getProfile());
    const fetchedJson = (await fetched.json()) as { profile: { personalDetails: { fullName: string } } };
    expect(fetchedJson.profile.personalDetails.fullName).toBe(
      SAMPLE_DEMO_PROFILE.personalDetails.fullName,
    );

    // Foreign-key ownership verification on POST /api/cvs
    const foreignUser = usersRepo.create({
      email: 'foreign-owner@ateliercv.studio',
      name: 'Foreign Owner',
      passwordHash: hashPassword('StrongPass123!'),
    });
    const foreignJob = jobAnalysesRepo.create(foreignUser.id, {
      jobTitle: 'Foreign Job',
      companyName: 'Other Corp',
      rawDescription: 'Secret job description',
      analysis: JobAnalysisPayloadSchema.parse({}),
    });
    const fkReq = authedRequest('http://localhost/api/cvs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Cross-tenant CV', jobAnalysisId: foreignJob.id }),
    });
    const fkRes = await runWithRequestContext(fkReq, () => postCv(fkReq));
    expect(fkRes.status).toBe(404);

    // GET /api/applications/[id] and PATCH /api/settings
    const app = applicationsRepo.create(testUserId, {
      companyName: 'Linearis',
      roleTitle: 'Staff Engineer',
    });
    const appGetReq = authedRequest(`http://localhost/api/applications/${app.id}`);
    const appGetRes = await runWithRequestContext(appGetReq, () =>
      getApplicationById(appGetReq, { params: Promise.resolve({ id: app.id }) }),
    );
    expect(appGetRes.status).toBe(200);

    const patchSettingsReq = authedRequest('http://localhost/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ theme: 'dark' }),
    });
    const patchSettingsRes = await runWithRequestContext(patchSettingsReq, () =>
      patchSettings(patchSettingsReq),
    );
    expect(patchSettingsRes.status).toBe(200);
    const patchSettingsJson = (await patchSettingsRes.json()) as { settings: { theme: string } };
    expect(patchSettingsJson.settings.theme).toBe('dark');

    testSessionCookie = '';
  });
});
