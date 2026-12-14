import { describe, expect, it, afterAll, vi } from 'vite-plus/test';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { closeDb, getDb, getDbSchemaVersion, withTransaction } from '@/lib/db/client';
import {
  applicationsRepo,
  coverLettersRepo,
  cvsRepo,
  jobAnalysesRepo,
  profilesRepo,
  usersRepo,
} from '@/lib/db/repositories';
import {
  createEphemeralDemoWorkspace,
  DEMO_USER_EMAIL,
  DEMO_USER_PASSWORD,
  ensureDemoSeeded,
} from '@/lib/seed/demo';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { createPrintToken, verifyPrintToken } from '@/lib/auth/print-token';
import { packSignedSessionCookie } from '@/lib/auth/session';
import { decryptSecret, encryptSecret } from '@/lib/security/crypto';
import {
  assertSafeExternalUrl,
  fetchExternalSafe,
  SsrfBlockedError,
} from '@/lib/security/ssrf';
import { checkRateLimit, clearRateLimitBuckets } from '@/lib/security/rate-limit';
import { sanitizeFileName, validateUpload } from '@/lib/security/upload';
import {
  CVDesignConfigSchema,
  ProfilePhotoConfigSchema,
  TemplateMetadataSchema,
} from '@/types';
import { mockPinnedHttp } from '../../../tests/helpers/mock-http';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-cv-test-'));
const savedDbPath = process.env.ATELIER_DB_PATH;
process.env.ATELIER_DB_PATH = path.join(tempDir, 'test.db');

afterAll(() => {
  closeDb();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  if (savedDbPath === undefined) {
    delete process.env.ATELIER_DB_PATH;
  } else {
    process.env.ATELIER_DB_PATH = savedDbPath;
  }
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('Phase 1 Foundation', () => {
  it('initializes all 13 SQLite tables and seeds demo data idempotently', () => {
    const db = getDb();
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
      .all()
      .map((r) => String((r as { name: string }).name));

    expect(tables).toHaveLength(13);
    expect(tables).toEqual(
      expect.arrayContaining([
        'users',
        'sessions',
        'career_profiles',
        'cv_documents',
        'cv_versions',
        'job_analyses',
        'cover_letters',
        'applications',
        'user_settings',
        'favorite_templates',
        'uploaded_assets',
        'custom_cv_templates',
        'custom_cover_letter_templates',
      ]),
    );

    const first = ensureDemoSeeded();
    const second = ensureDemoSeeded();
    expect(first.user.email).toBe(DEMO_USER_EMAIL);
    expect(first.seededNow).toBe(true);
    expect(second.seededNow).toBe(false);

    expect(profilesRepo.getByUserId(first.user.id)).not.toBeNull();
    expect(cvsRepo.listByUser(first.user.id)).toHaveLength(3);
    expect(jobAnalysesRepo.listByUser(first.user.id)).toHaveLength(2);
    expect(coverLettersRepo.listByUser(first.user.id)).toHaveLength(2);
    expect(applicationsRepo.listByUser(first.user.id)).toHaveLength(4);
  });

  it('hashes and verifies passwords with scrypt + timingSafeEqual', () => {
    const hash = hashPassword(DEMO_USER_PASSWORD);
    expect(verifyPassword(DEMO_USER_PASSWORD, hash)).toBe(true);
    expect(verifyPassword('NotThePassword123', hash)).toBe(false);
  });

  it('creates and verifies HMAC print tokens scoped by resource', () => {
    const token = createPrintToken(
      { resourceType: 'cv', resourceId: 'cv-123', userId: 'user-1' },
      60,
    );
    const ok = verifyPrintToken(token, { resourceType: 'cv', resourceId: 'cv-123' });
    expect(ok?.userId).toBe('user-1');

    expect(
      verifyPrintToken(token, { resourceType: 'cover-letter', resourceId: 'cv-123' }),
    ).toBeNull();
    expect(verifyPrintToken(`${token}tampered`)).toBeNull();
  });

  it('encrypts and decrypts secrets with AES-256-GCM', () => {
    const plaintext = 'sk-test-atelier-1234567890';
    const encrypted = encryptSecret(plaintext);
    expect(encrypted).not.toContain(plaintext);
    expect(decryptSecret(encrypted)).toBe(plaintext);
  });

  it('blocks loopback, link-local metadata, and private IPs in SSRF guard', async () => {
    await expect(assertSafeExternalUrl('http://127.0.0.1/internal')).rejects.toBeInstanceOf(
      SsrfBlockedError,
    );
    await expect(
      assertSafeExternalUrl('http://169.254.169.254/latest/meta-data/'),
    ).rejects.toBeInstanceOf(SsrfBlockedError);
    await expect(assertSafeExternalUrl('http://[::1]:8080')).rejects.toBeInstanceOf(
      SsrfBlockedError,
    );
    await expect(assertSafeExternalUrl('file:///etc/passwd')).rejects.toBeInstanceOf(
      SsrfBlockedError,
    );
  });

  it('enforces sliding-window rate limits and magic-byte upload checks', () => {
    clearRateLimitBuckets();
    const r1 = checkRateLimit('ip:1', { windowMs: 10_000, maxRequests: 2 });
    const r2 = checkRateLimit('ip:1', { windowMs: 10_000, maxRequests: 2 });
    const r3 = checkRateLimit('ip:1', { windowMs: 10_000, maxRequests: 2 });
    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(false);

    const pdfOk = validateUpload({
      fileName: 'resume.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.7\n...'),
    });
    expect(pdfOk.valid).toBe(true);
    expect(pdfOk.kind).toBe('cv-pdf');

    const badMagic = validateUpload({
      fileName: 'fake.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('NOT_A_PDF_HEADER'),
    });
    expect(badMagic.valid).toBe(false);
    expect(sanitizeFileName('.')).toBe('upload');
    expect(sanitizeFileName('..')).toBe('upload');
    expect(sanitizeFileName('../../evil.pdf')).toBe('evil.pdf');
  });

  it('validates expanded CV design/template schemas and blocks SVG photo data URIs', () => {
    const parsedDesign = CVDesignConfigSchema.parse({});
    expect(parsedDesign.visibility.showHeadline).toBe(true);
    expect(parsedDesign.visibility.showLanguageMeters).toBe(true);
    expect(parsedDesign.icons.languageStyle).toBe('auto');
    expect(parsedDesign.layout.premiumVariant).toBe('none');

    const knobDesign = CVDesignConfigSchema.parse({
      icons: { skillStyle: 'knob-slider', languageStyle: 'rings' },
      layout: { premiumVariant: 'arch-obsidian' },
    });
    expect(knobDesign.icons.skillStyle).toBe('knob-slider');
    expect(knobDesign.icons.languageStyle).toBe('rings');
    expect(knobDesign.layout.premiumVariant).toBe('arch-obsidian');

    const tpl = TemplateMetadataSchema.parse({
      id: 'test-premium',
      name: 'Test Premium',
      tagline: 'Tag',
      description: 'Desc',
      category: 'premium',
      atsCompatibility: 'high',
      blueprint: 'single-column',
      defaultDesign: {},
    });
    expect(tpl.tier).toBe('classic');
    expect(tpl.jobRoles).toEqual([]);

    expect(ProfilePhotoConfigSchema.safeParse({ dataUrl: '' }).success).toBe(true);
    expect(
      ProfilePhotoConfigSchema.safeParse({ dataUrl: '/api/assets/avatar?id=abc-123' }).success,
    ).toBe(true);
    expect(
      ProfilePhotoConfigSchema.safeParse({ dataUrl: 'data:image/png;base64,iVBORw0KGgo=' }).success,
    ).toBe(true);
    expect(
      ProfilePhotoConfigSchema.safeParse({
        dataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
      }).success,
    ).toBe(false);
  });

  it('supports avatar print tokens, fail-closed prod secrets, and hardened crypto', () => {
    const avatarToken = createPrintToken({
      resourceType: 'avatar',
      resourceId: 'asset-42',
      userId: 'user-7',
    });
    expect(
      verifyPrintToken(avatarToken, { resourceType: 'avatar', resourceId: 'asset-42' })?.userId,
    ).toBe('user-7');

    // Hardened scrypt v2 encryption with AAD + legacy v1 compatibility
    const enc = encryptSecret('sk-live-secret', 'user:1');
    expect(enc.startsWith('v2:')).toBe(true);
    expect(decryptSecret(enc, 'user:1')).toBe('sk-live-secret');
    expect(() => decryptSecret(enc, 'user:2')).toThrow();

    // Legacy v1 read-only compatibility
    const legacyKey = crypto
      .createHash('sha256')
      .update('atelier-cv-dev-only-encryption-key-change-in-prod', 'utf8')
      .digest();
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', legacyKey, iv);
    const ct = Buffer.concat([cipher.update('legacy-key', 'utf8'), cipher.final()]);
    const v1Payload = [
      'v1',
      iv.toString('base64url'),
      cipher.getAuthTag().toString('base64url'),
      ct.toString('base64url'),
    ].join(':');
    expect(decryptSecret(v1Payload)).toBe('legacy-key');

    // Fail-closed production check
    const prevEnv = { ...process.env };
    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
      delete process.env.ALLOW_DEV_FALLBACK_SECRETS;
      delete process.env.SESSION_SECRET;
      delete process.env.APP_ENCRYPTION_KEY;
      delete process.env.PRINT_TOKEN_SECRET;

      expect(() => packSignedSessionCookie('abc')).toThrow();
      expect(() => encryptSecret('abc')).toThrow();
      expect(() =>
        createPrintToken({ resourceType: 'cv', resourceId: '1', userId: '1' }),
      ).toThrow();
    } finally {
      process.env = prevEnv;
    }
  });

  it('blocks extended IPv6 SSRF ranges and re-validates redirects in fetchExternalSafe', async () => {
    const blocked = [
      'http://[::7f00:1]/',
      'http://[::127.0.0.1]/',
      'http://[64:ff9b::1]/',
      'http://[2001::1]/',
      'http://[2001:db8::1]/',
    ];
    for (const url of blocked) {
      await expect(assertSafeExternalUrl(url)).rejects.toBeInstanceOf(SsrfBlockedError);
    }

    const { calls } = mockPinnedHttp(() => ({
      status: 302,
      headers: { location: 'http://127.0.0.1/secret' },
    }));
    await expect(fetchExternalSafe('https://93.184.216.34/start')).rejects.toBeInstanceOf(
      SsrfBlockedError,
    );
    expect(calls).toHaveLength(1);
    vi.restoreAllMocks();
  });

  it('runs DB migrations, atomic transactions, pre-restore snapshots, and ephemeral demos', () => {
    expect(getDbSchemaVersion()).toBeGreaterThanOrEqual(2);

    const demo = ensureDemoSeeded();
    const cv = cvsRepo.listByUser(demo.user.id)[0]!;
    const versionsBefore = cvsRepo.listVersions(cv.id, demo.user.id);
    const targetVersion = versionsBefore[versionsBefore.length - 1]!;

    const restored = cvsRepo.restoreVersion(cv.id, targetVersion.id, demo.user.id);
    expect(restored).not.toBeNull();
    const versionsAfter = cvsRepo.listVersions(cv.id, demo.user.id);
    expect(versionsAfter.length).toBe(versionsBefore.length + 1);
    expect(versionsAfter[0]?.label).toContain('Pre-restore safety snapshot');

    // Transaction rollback check
    expect(() =>
      withTransaction(() => {
        usersRepo.create({
          email: 'rollback-test@ateliercv.studio',
          name: 'Rollback',
          passwordHash: hashPassword('RollbackPass123!'),
        });
        throw new Error('force rollback');
      }),
    ).toThrow('force rollback');
    expect(usersRepo.getByEmail('rollback-test@ateliercv.studio')).toBeNull();

    // Ephemeral demo isolation + expired pruning
    const db = getDb();
    const expiredId = crypto.randomUUID();
    const oldIso = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
    db.prepare(
      `INSERT INTO users (id, email, name, password_hash, role, is_ephemeral, created_at, updated_at)
       VALUES (?, ?, 'Expired Demo', ?, 'member', 1, ?, ?)`,
    ).run(
      expiredId,
      `demo-expired-${expiredId}@ephemeral.ateliercv.studio`,
      hashPassword('ExpiredPass123!'),
      oldIso,
      oldIso,
    );

    const eph1 = createEphemeralDemoWorkspace();
    const eph2 = createEphemeralDemoWorkspace();
    expect(eph1.user.id).not.toBe(eph2.user.id);
    expect(eph1.user.email).toMatch(/^demo-.*@ephemeral\.ateliercv\.studio$/);
    expect(usersRepo.getById(expiredId)).toBeNull();
    expect(cvsRepo.listByUser(eph1.user.id)).toHaveLength(3);
  });
});
