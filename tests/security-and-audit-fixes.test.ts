import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import JSZip from 'jszip';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { closeDb, getDb, withTransaction } from '@/lib/db/client';
import {
  cvsRepo,
  profilesRepo,
  sessionsRepo,
  settingsRepo,
  usersRepo,
} from '@/lib/db/repositories';
import {
  createPrintToken,
  hashPassword,
  packSignedSessionCookie,
  SESSION_COOKIE_NAME,
  verifyPrintToken,
} from '@/lib/auth';
import { decryptSecret, encryptSecret } from '@/lib/security/crypto';
import {
  checkRateLimit,
  clearRateLimitBuckets,
} from '@/lib/security/rate-limit';
import {
  assertSafeExternalUrl,
  fetchExternalSafe,
  SsrfBlockedError,
} from '@/lib/security/ssrf';
import {
  exportCoverLetterToDocx,
  exportCvToDocx,
  renderCvWithPdfLib,
  sanitizePdfAscii,
} from '@/lib/export';
import { parseDocumentBuffer } from '@/lib/parsers';
import { redactPiiForExternalLlm } from '@/lib/ai';
import { applyTemplateToDesign, SAMPLE_DEMO_PROFILE } from '@/lib/templates';
import { mockPinnedHttp } from './helpers/mock-http';
import { PUT as putProfile, GET as getProfile } from '@/server/api/profile/route';
import { runWithRequestContext } from '@/server/request-context';
import type { CoverLetter, CVDocument } from '@/types';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-sec-audit-'));
const dbPath = path.join(tempDir, 'sec-audit.db');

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

const savedEnv: Record<string, string | undefined> = {};

function snapshotEnv(keys: string[]) {
  for (const key of keys) {
    savedEnv[key] = process.env[key];
  }
}

function restoreEnv() {
  for (const [key, val] of Object.entries(savedEnv)) {
    if (val === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = val;
    }
  }
}

beforeAll(() => {
  snapshotEnv([
    'NODE_ENV',
    'ALLOW_DEV_FALLBACK_SECRETS',
    'PRINT_TOKEN_SECRET',
    'SESSION_SECRET',
    'APP_ENCRYPTION_KEY',
  ]);

  savedDbPath = process.env.ATELIER_DB_PATH;
  process.env.ATELIER_DB_PATH = dbPath;
  getDb();

  const user = usersRepo.create({
    email: 'security-audit@ateliercv.studio',
    name: 'Security Audit Tester',
    passwordHash: hashPassword('StrongPass123!'),
  });
  testUserId = user.id;
  const rawTok = 'audit-session-raw-token';
  sessionsRepo.create(testUserId, rawTok, 1);
  testSessionCookie = packSignedSessionCookie(rawTok);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  restoreEnv();
  vi.useRealTimers();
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

describe('Security & Phase 1-2 Audit Fix Verification', () => {
  it('fails closed in production when PRINT_TOKEN_SECRET, SESSION_SECRET, or APP_ENCRYPTION_KEY are missing or too short', () => {
    vi.stubEnv('NODE_ENV', 'production');
    delete process.env.ALLOW_DEV_FALLBACK_SECRETS;
    delete process.env.PRINT_TOKEN_SECRET;
    delete process.env.SESSION_SECRET;
    delete process.env.APP_ENCRYPTION_KEY;

    expect(() =>
      createPrintToken({ resourceType: 'cv', resourceId: 'cv-1', userId: 'u-1' }),
    ).toThrow(/PRINT_TOKEN_SECRET/i);
    expect(() => packSignedSessionCookie('raw-token')).toThrow(/SESSION_SECRET/i);
    expect(() => encryptSecret('sk-test-secret')).toThrow(/APP_ENCRYPTION_KEY/i);

    // Too-short secrets (< 32 chars) must also fail closed
    process.env.PRINT_TOKEN_SECRET = 'too-short';
    process.env.SESSION_SECRET = 'too-short';
    process.env.APP_ENCRYPTION_KEY = 'too-short';

    expect(() =>
      createPrintToken({ resourceType: 'cv', resourceId: 'cv-1', userId: 'u-1' }),
    ).toThrow(/32 characters/i);
    expect(() => packSignedSessionCookie('raw-token')).toThrow(/32 characters/i);
    expect(() => encryptSecret('sk-test-secret')).toThrow(/32 characters/i);

    // Explicit >=32 char secrets succeed in strict production mode
    process.env.PRINT_TOKEN_SECRET = 'p'.repeat(32);
    process.env.SESSION_SECRET = 's'.repeat(32);
    process.env.APP_ENCRYPTION_KEY = 'e'.repeat(32);

    const tok = createPrintToken({ resourceType: 'cv', resourceId: 'cv-1', userId: 'u-1' });
    expect(verifyPrintToken(tok, { resourceType: 'cv', resourceId: 'cv-1' })?.userId).toBe('u-1');
    expect(packSignedSessionCookie('raw-token')).toContain('.');
    const enc = encryptSecret('sk-test-secret', 'u-1');
    expect(decryptSecret(enc, 'u-1')).toBe('sk-test-secret');

    // Explicit dev fallback opt-in also allows execution without throwing
    delete process.env.PRINT_TOKEN_SECRET;
    process.env.ALLOW_DEV_FALLBACK_SECRETS = 'true';
    expect(() =>
      createPrintToken({ resourceType: 'cv', resourceId: 'cv-1', userId: 'u-1' }),
    ).not.toThrow();
  });

  it('supports avatar-scoped print tokens and rejects mismatched resourceType or resourceId', () => {
    const avatarToken = createPrintToken(
      { resourceType: 'avatar', resourceId: 'asset-42', userId: 'user-77' },
      120,
    );

    const valid = verifyPrintToken(avatarToken, {
      resourceType: 'avatar',
      resourceId: 'asset-42',
    });
    expect(valid?.userId).toBe('user-77');
    expect(valid?.resourceType).toBe('avatar');

    expect(
      verifyPrintToken(avatarToken, { resourceType: 'cv', resourceId: 'asset-42' }),
    ).toBeNull();
    expect(
      verifyPrintToken(avatarToken, { resourceType: 'avatar', resourceId: 'asset-other' }),
    ).toBeNull();

    const expiredToken = createPrintToken(
      { resourceType: 'avatar', resourceId: 'asset-42', userId: 'user-77' },
      -10,
    );
    expect(
      verifyPrintToken(expiredToken, { resourceType: 'avatar', resourceId: 'asset-42' }),
    ).toBeNull();
  });

  it('blocks IPv6 SSRF variants ([::7f00:1], ::ffff:127.0.0.1, NAT64, Teredo) and blocks unsafe redirect hops', async () => {
    const blockedUrls = [
      'http://[::7f00:1]/admin',
      'http://[::ffff:127.0.0.1]/admin',
      'http://[64:ff9b::127.0.0.1]/',
      'http://[2001::1]/',
      'http://[fc00::1]/',
      'http://[fe80::1]/',
    ];
    for (const url of blockedUrls) {
      await expect(assertSafeExternalUrl(url)).rejects.toBeInstanceOf(SsrfBlockedError);
    }

    // Redirect hop to loopback must be blocked before fetching the redirect target
    const { calls } = mockPinnedHttp(() => ({
      status: 302,
      headers: { Location: 'http://127.0.0.1:8080/internal-secret' },
    }));

    await expect(fetchExternalSafe('https://1.1.1.1/start')).rejects.toBeInstanceOf(
      SsrfBlockedError,
    );
    expect(calls).toHaveLength(1);
  });

  it('enforces 16-byte AES-256-GCM auth tags and rejects AAD mismatches', () => {
    const encrypted = encryptSecret('gemini-api-key-999', 'user-alpha');
    const parts = encrypted.split(':');
    expect(parts[0]).toBe('v2');
    expect(parts).toHaveLength(5);

    // Correct AAD succeeds
    expect(decryptSecret(encrypted, 'user-alpha')).toBe('gemini-api-key-999');

    // Wrong or missing AAD fails authentication
    expect(() => decryptSecret(encrypted, 'user-beta')).toThrow();
    expect(() => decryptSecret(encrypted)).toThrow();

    // Truncated 4-byte GCM tag must be rejected
    const shortTag = Buffer.from([1, 2, 3, 4]).toString('base64url');
    const forgedShortTagPayload = [parts[0], parts[1], parts[2], shortTag, parts[4]].join(':');
    expect(() => decryptSecret(forgedShortTagPayload, 'user-alpha')).toThrow(
      /Invalid encrypted payload parameters/i,
    );
  });

  it('isolates rate-limiter bucket expiries across routes with different windowMs values', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-07T12:00:00.000Z'));
    clearRateLimitBuckets();

    const shortKey = 'route:short:ip1';
    const longKey = 'route:long:ip1';

    expect(checkRateLimit(shortKey, { windowMs: 100, maxRequests: 1 }).allowed).toBe(true);
    expect(checkRateLimit(shortKey, { windowMs: 100, maxRequests: 1 }).allowed).toBe(false);

    expect(checkRateLimit(longKey, { windowMs: 60_000, maxRequests: 1 }).allowed).toBe(true);
    expect(checkRateLimit(longKey, { windowMs: 60_000, maxRequests: 1 }).allowed).toBe(false);

    // Advance 150ms: short bucket expires while long bucket remains blocked
    vi.advanceTimersByTime(150);

    expect(checkRateLimit(shortKey, { windowMs: 100, maxRequests: 1 }).allowed).toBe(true);
    expect(checkRateLimit(longKey, { windowMs: 60_000, maxRequests: 1 }).allowed).toBe(false);
  });

  it('re-extracts pdf-lib text via fallback stream parser, folds diacritics, and exports complete DOCX/PDF-lib sections', async () => {
    // 1. Build a real PDF with pdf-lib and verify parseDocumentBuffer extracts text cleanly
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const page = pdfDoc.addPage([595, 842]);
    page.drawText('Klara Novakova', { x: 48, y: 780, size: 14, font });
    page.drawText('Principal Frontend Engineer — Zurich', { x: 48, y: 756, size: 11, font });
    page.drawText('Experience: Helvetia Cloud Systems (2022 - Present)', {
      x: 48,
      y: 732,
      size: 11,
      font,
    });
    const pdfBuf = Buffer.from(await pdfDoc.save());

    const parsed = await parseDocumentBuffer({
      buffer: pdfBuf,
      fileName: 'klara-cv.pdf',
      mimeType: 'application/pdf',
    });
    expect(parsed.format).toBe('pdf');
    expect(parsed.isLikelyScanned).toBe(false);
    expect(parsed.rawText).toContain('Klara Novakova');
    expect(parsed.rawText).toContain('Helvetia Cloud Systems');

    // 2. Verify diacritic folding in pdf-lib sanitization
    const folded = sanitizePdfAscii('Łódź — Žižkov Ğüneş İstanbul');
    expect(folded).toContain('Lódz');
    expect(folded).toContain('Zizkov');
    expect(folded).toContain('Günes Istanbul');

    // 3. Verify DOCX & pdf-lib export full field parity
    const design = applyTemplateToDesign('editorial-classic');
    design.customSections = [
      {
        id: 'sec-patents',
        title: 'Patents & Publications',
        placement: 'main',
        items: [
          {
            id: 'pat-1',
            heading: 'Adaptive Layout Solver',
            subheading: 'EP-2025-991',
            dateRange: '2025',
            description: 'Deterministic multi-column pagination.',
            bullets: ['Zero overflow across A4 and Letter'],
          },
        ],
      },
    ];
    const cv: CVDocument = {
      id: 'cv-full-parity',
      userId: testUserId,
      title: 'Full Parity CV',
      targetRole: 'Principal Engineer',
      targetCompany: 'Atelier',
      jobAnalysisId: null,
      templateId: 'editorial-classic',
      profileSnapshot: SAMPLE_DEMO_PROFILE,
      designConfig: design,
      atsReport: null,
      isDemo: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const pdfOut = await renderCvWithPdfLib(cv);
    expect(pdfOut.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(pdfOut.length).toBeGreaterThan(2000);

    const docxOut = await exportCvToDocx(cv);
    const docxXml = await (await JSZip.loadAsync(docxOut))
      .file('word/document.xml')!
      .async('string');
    expect(docxXml).toContain('github.com/elenavance');
    expect(docxXml).toContain('Swiss Civic Tech Initiative');
    expect(docxXml).toContain('Marcus Lindqvist');
    expect(docxXml).toContain('PATENTS');
    expect(docxXml).toContain('EP-2025-991');

    const letter: CoverLetter = {
      id: 'cl-full-parity',
      userId: testUserId,
      cvId: cv.id,
      jobAnalysisId: null,
      title: 'Cover Letter',
      companyName: 'Atelier',
      roleTitle: 'Principal Engineer',
      recipientName: 'Hiring Lead',
      tone: 'editorial',
      content: {
        senderName: 'Elena Vance',
        senderEmail: 'elena@example.com',
        senderPhone: '+41 44 580 19 40',
        senderLocation: 'Zurich',
        dateLine: 'Dec 7, 2026',
        recipientTitle: 'CTO',
        salutation: 'Dear Hiring Lead,',
        openingParagraph: 'Opening.',
        bodyParagraphs: ['Body paragraph.'],
        closingParagraph: 'Closing.',
        signOff: 'Sincerely,',
        signatureName: 'Elena Vance',
      },
      isDemo: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const clDocx = await exportCoverLetterToDocx(letter, design);
    const clXml = await (await JSZip.loadAsync(clDocx))
      .file('word/document.xml')!
      .async('string');
    expect(clXml).toContain('Re: Principal Engineer');
  });

  it('rejects wrapped { profile } payloads on PUT /api/profile, redacts PII, and ensures withTransaction & restoreVersion safety snapshots', async () => {
    // 1. PUT /api/profile rejects { profile: ... } without wiping saved profile
    profilesRepo.upsert(testUserId, SAMPLE_DEMO_PROFILE);
    const wrappedReq = authedRequest('http://localhost/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile: SAMPLE_DEMO_PROFILE }),
    });
    const wrappedRes = await runWithRequestContext(wrappedReq, () => putProfile(wrappedReq));
    expect(wrappedRes.status).toBe(400);

    const getProfileReq = authedRequest('http://localhost/api/profile');
    const getRes = await runWithRequestContext(getProfileReq, () => getProfile());
    const getJson = (await getRes.json()) as {
      profile: { personalDetails: { fullName: string } };
    };
    expect(getJson.profile.personalDetails.fullName).toBe(
      SAMPLE_DEMO_PROFILE.personalDetails.fullName,
    );

    // 2. privacyRedactPii helper strips name, email, phone, and street address
    const redacted = redactPiiForExternalLlm(
      'Candidate Elena Vance (elena.vance@atelier.ch, +41 44 580 19 40) at 120 Market Street.',
      {
        fullName: 'Elena Vance',
        email: 'elena.vance@atelier.ch',
        phone: '+41 44 580 19 40',
      },
    );
    expect(redacted).not.toContain('Elena Vance');
    expect(redacted).not.toContain('elena.vance@atelier.ch');
    expect(redacted).not.toContain('+41 44 580 19 40');
    expect(redacted).not.toContain('Market Street');
    expect(redacted).toContain('[CANDIDATE_NAME]');

    // 3. withTransaction atomicity rolls back partial updates on error
    settingsRepo.update(testUserId, { defaultPaperSize: 'A4' });
    expect(() =>
      withTransaction(() => {
        settingsRepo.update(testUserId, { defaultPaperSize: 'Letter' });
        throw new Error('Simulated transaction abort');
      }),
    ).toThrow('Simulated transaction abort');
    expect(settingsRepo.getOrCreate(testUserId).defaultPaperSize).toBe('A4');

    // 4. restoreVersion creates a pre-restore safety snapshot before overwriting
    const createdCv = cvsRepo.create(testUserId, {
      title: 'Snapshot Test CV',
      templateId: 'editorial-classic',
      profileSnapshot: SAMPLE_DEMO_PROFILE,
      designConfig: applyTemplateToDesign('editorial-classic'),
    });
    const v1 = cvsRepo.createVersion(createdCv.id, testUserId, 'Initial Baseline');
    expect(v1).not.toBeNull();

    const updatedProfile = {
      ...SAMPLE_DEMO_PROFILE,
      headline: 'Modified Headline Before Restore',
    };
    cvsRepo.update(createdCv.id, testUserId, { profileSnapshot: updatedProfile });

    const restored = cvsRepo.restoreVersion(createdCv.id, v1!.id, testUserId);
    expect(restored?.profileSnapshot.headline).toBe(SAMPLE_DEMO_PROFILE.headline);

    const versions = cvsRepo.listVersions(createdCv.id, testUserId);
    expect(versions.length).toBe(2);
    expect(versions.some((v) => v.label.includes('Pre-restore safety snapshot'))).toBe(true);
  });
});
