import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';
import { closeDb, getDb } from '@/lib/db/client';
import { sessionsRepo, usersRepo } from '@/lib/db/repositories';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import {
  packSignedSessionCookie,
  unpackSignedSessionCookie,
} from '@/lib/auth/session';
import { createPrintToken, verifyPrintToken } from '@/lib/auth/print-token';
import { decryptSecret, encryptSecret } from '@/lib/security/crypto';
import {
  checkRateLimit,
  clearRateLimitBuckets,
} from '@/lib/security/rate-limit';
import { assertSafeExternalUrl, SsrfBlockedError } from '@/lib/security/ssrf';
import { validateUpload } from '@/lib/security/upload';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-auth-sec-'));
const dbPath = path.join(tempDir, 'auth-sec.db');
let savedDbPath: string | undefined;

beforeAll(() => {
  savedDbPath = process.env.ATELIER_DB_PATH;
  process.env.ATELIER_DB_PATH = dbPath;
  getDb();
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

describe('Authentication, Sessions & Security Controls', () => {
  it('hashes passwords with scrypt and verifies using timingSafeEqual', () => {
    const password = 'Atelier-Strong-Password-2026!';
    const hash = hashPassword(password);
    expect(hash.startsWith('scrypt$')).toBe(true);
    expect(hash.split('$')).toHaveLength(6);
    expect(hash).not.toContain(password);
    expect(verifyPassword(password, hash)).toBe(true);
    expect(verifyPassword('Wrong-Password-2026!', hash)).toBe(false);
    expect(verifyPassword(password, 'malformed-hash')).toBe(false);
  });

  it('creates, signs, validates, and revokes database-backed user sessions', () => {
    const user = usersRepo.create({
      email: 'qa-session@ateliercv.studio',
      name: 'QA Session Tester',
      passwordHash: hashPassword('SecretPass123!'),
    });

    const rawToken = crypto.randomBytes(32).toString('base64url');
    const session = sessionsRepo.create(user.id, rawToken, 14);
    expect(session.userId).toBe(user.id);

    const signedCookie = packSignedSessionCookie(rawToken);
    expect(signedCookie).toContain('.');

    const unpacked = unpackSignedSessionCookie(signedCookie);
    expect(unpacked).toBe(rawToken);

    // Tampered cookie signature must fail verification
    expect(unpackSignedSessionCookie(`${signedCookie}x`)).toBeNull();
    expect(unpackSignedSessionCookie('invalid-cookie-without-dot')).toBeNull();

    const active = sessionsRepo.getValidByRawToken(rawToken);
    expect(active?.userId).toBe(user.id);

    // Revoke session
    sessionsRepo.deleteByRawToken(rawToken);
    expect(sessionsRepo.getValidByRawToken(rawToken)).toBeNull();
  });

  it('creates and verifies HMAC print tokens scoped by resource type and ID', () => {
    const token = createPrintToken(
      { resourceType: 'cv', resourceId: 'cv-abc', userId: 'user-xyz' },
      60,
    );
    const verified = verifyPrintToken(token, {
      resourceType: 'cv',
      resourceId: 'cv-abc',
    });
    expect(verified?.userId).toBe('user-xyz');

    expect(
      verifyPrintToken(token, { resourceType: 'cover-letter', resourceId: 'cv-abc' }),
    ).toBeNull();
    expect(
      verifyPrintToken(token, { resourceType: 'cv', resourceId: 'cv-other' }),
    ).toBeNull();
    expect(verifyPrintToken(`${token}tamper`)).toBeNull();
  });

  it('blocks SSRF targets including 127.0.0.1, 169.254.169.254, and 10.0.0.1', async () => {
    const blockedUrls = [
      'http://127.0.0.1/admin',
      'http://127.0.0.1:3000/api/auth/me',
      'http://169.254.169.254/latest/meta-data/',
      'http://10.0.0.1/internal',
      'http://172.16.0.10/metrics',
      'http://192.168.1.1/router',
      'http://localhost:3000',
      'http://[::1]:8080/',
      'http://[::ffff:127.0.0.1]/',
      'http://metadata.google.internal/computeMetadata/v1/',
      'file:///etc/passwd',
      'http://user:pass@example.com/',
    ];

    for (const url of blockedUrls) {
      await expect(assertSafeExternalUrl(url)).rejects.toBeInstanceOf(
        SsrfBlockedError,
      );
    }
  });

  it('enforces sliding-window rate limiter limits per key', () => {
    clearRateLimitBuckets();
    const bucketKey = 'test:rate:key';
    const opts = { windowMs: 30_000, maxRequests: 3 };

    const r1 = checkRateLimit(bucketKey, opts);
    const r2 = checkRateLimit(bucketKey, opts);
    const r3 = checkRateLimit(bucketKey, opts);
    const r4 = checkRateLimit(bucketKey, opts);

    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(2);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(true);
    expect(r3.remaining).toBe(0);
    expect(r4.allowed).toBe(false);
    expect(r4.retryAfterSeconds).toBeGreaterThanOrEqual(1);

    // Independent key still allowed
    const other = checkRateLimit('test:rate:other', opts);
    expect(other.allowed).toBe(true);
  });

  it('encrypts and decrypts secrets cleanly with AES-256-GCM', () => {
    const secret = 'sk-proj-atelier-secret-key-9876543210';
    const encrypted = encryptSecret(secret);
    expect(encrypted).not.toContain(secret);
    expect(encrypted.split(':').length).toBeGreaterThanOrEqual(3);
    expect(decryptSecret(encrypted)).toBe(secret);

    // Tampered ciphertext must fail authentication tag verification
    const tampered = `${encrypted.slice(0, -4)}ffff`;
    expect(() => decryptSecret(tampered)).toThrow();
  });

  it('validates uploaded CV and image magic bytes and rejects oversized/spoofed files', () => {
    const validPdf = validateUpload({
      fileName: 'cv.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.7\n1 0 obj\n'),
    });
    expect(validPdf.valid).toBe(true);
    expect(validPdf.kind).toBe('cv-pdf');

    const validDocx = validateUpload({
      fileName: 'cv.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]),
    });
    expect(validDocx.valid).toBe(true);
    expect(validDocx.kind).toBe('cv-docx');

    const spoofedPdf = validateUpload({
      fileName: 'evil.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('MZ\x90\x00not-a-pdf'),
    });
    expect(spoofedPdf.valid).toBe(false);
  });
});
