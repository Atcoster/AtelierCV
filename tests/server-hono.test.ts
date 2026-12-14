import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';
import { createPrintToken, LOCAL_STUDIO_EMAIL } from '@/lib/auth';
import { closeDb, getDb } from '@/lib/db/client';
import { createApp } from '@/server/app';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-server-hono-'));
const dbPath = path.join(tempDir, 'server-hono.db');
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

describe('Hono Server App Integration', () => {
  it('attaches strict security headers and CSP on responses', async () => {
    const app = createApp();
    const res = await app.request('http://localhost/api/health');

    expect(res.status).toBe(200);
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('X-Frame-Options')).toBe('DENY');

    const csp = res.headers.get('Content-Security-Policy') ?? '';
    expect(csp).toContain("font-src 'self' data:");
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it('serves GET /api/health with status ok', async () => {
    const app = createApp();
    const res = await app.request('http://localhost/api/health');

    expect(res.status).toBe(200);
    const body = (await res.json()) as { status: string; timestamp: string };
    expect(body.status).toBe('ok');
    expect(typeof body.timestamp).toBe('string');
  });

  it('rejects unauthenticated GET /api/cvs and authenticates via POST /api/auth/demo Set-Cookie', async () => {
    const app = createApp();

    const unauthRes = await app.request('http://localhost/api/cvs');
    expect(unauthRes.status).toBe(401);

    const demoRes = await app.request('http://localhost/api/auth/demo', {
      method: 'POST',
    });
    expect(demoRes.status).toBe(200);

    const setCookie = demoRes.headers.get('Set-Cookie') ?? '';
    expect(setCookie).toContain('atelier_session=');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Lax');

    const cookiePair = setCookie.split(';')[0]!;
    const authedCvsRes = await app.request('http://localhost/api/cvs', {
      headers: { Cookie: cookiePair },
    });
    expect(authedCvsRes.status).toBe(200);
    const cvsJson = (await authedCvsRes.json()) as { cvs: Array<{ id: string }> };
    expect(Array.isArray(cvsJson.cvs)).toBe(true);
    expect(cvsJson.cvs.length).toBeGreaterThan(0);
  });

  it('enforces auth on GET /api/print/cv/:id and accepts valid signed print tokens', async () => {
    const app = createApp();

    const demoRes = await app.request('http://localhost/api/auth/demo', {
      method: 'POST',
    });
    expect(demoRes.status).toBe(200);
    const demoJson = (await demoRes.json()) as { user: { id: string } };
    const cookiePair = (demoRes.headers.get('Set-Cookie') ?? '').split(';')[0]!;

    const cvsRes = await app.request('http://localhost/api/cvs', {
      headers: { Cookie: cookiePair },
    });
    const cvsJson = (await cvsRes.json()) as { cvs: Array<{ id: string }> };
    const cvId = cvsJson.cvs[0]!.id;

    const unauthPrint = await app.request(`http://localhost/api/print/cv/${cvId}`);
    expect(unauthPrint.status).toBe(401);

    const token = createPrintToken({
      resourceType: 'cv',
      resourceId: cvId,
      userId: demoJson.user.id,
    });
    const tokenPrint = await app.request(
      `http://localhost/api/print/cv/${cvId}?token=${encodeURIComponent(token)}`,
    );
    expect(tokenPrint.status).toBe(200);
    const printJson = (await tokenPrint.json()) as { cv: { id: string } };
    expect(printJson.cv.id).toBe(cvId);
  });

  it('auto-provisions and reuses the local studio user without cookies when AUTH_MODE=local', async () => {
    const prevAuthMode = process.env.AUTH_MODE;
    process.env.AUTH_MODE = 'local';
    try {
      const app = createApp();

      const firstMeRes = await app.request('http://localhost/api/auth/me');
      expect(firstMeRes.status).toBe(200);
      const firstMe = (await firstMeRes.json()) as {
        user?: { id: string; email: string; name: string } | null;
        authMode?: string;
      };
      expect(firstMe.authMode).toBe('local');
      expect(firstMe.user?.id).toBeTruthy();
      expect(firstMe.user?.email).toBe(LOCAL_STUDIO_EMAIL);

      const cvsRes = await app.request('http://localhost/api/cvs');
      expect(cvsRes.status).toBe(200);
      const cvsJson = (await cvsRes.json()) as { cvs: unknown[] };
      expect(Array.isArray(cvsJson.cvs)).toBe(true);

      const secondMeRes = await app.request('http://localhost/api/auth/me');
      expect(secondMeRes.status).toBe(200);
      const secondMe = (await secondMeRes.json()) as {
        user?: { id: string; email: string } | null;
        authMode?: string;
      };
      expect(secondMe.authMode).toBe('local');
      expect(secondMe.user?.id).toBe(firstMe.user?.id);

      const row = getDb()
        .prepare('SELECT COUNT(*) AS count FROM users WHERE lower(email) = ?')
        .get(LOCAL_STUDIO_EMAIL) as { count: number } | undefined;
      expect(row?.count).toBe(1);
    } finally {
      if (prevAuthMode === undefined) {
        delete process.env.AUTH_MODE;
      } else {
        process.env.AUTH_MODE = prevAuthMode;
      }
    }
  });

  it('enforces 401 and returns authMode accounts in default test mode and AUTH_MODE=accounts', async () => {
    const app = createApp();

    const defaultCvsRes = await app.request('http://localhost/api/cvs');
    expect(defaultCvsRes.status).toBe(401);

    const defaultMeRes = await app.request('http://localhost/api/auth/me');
    expect(defaultMeRes.status).toBe(401);
    const defaultMe = (await defaultMeRes.json()) as {
      authMode?: string;
      user?: unknown;
      code?: string;
    };
    expect(defaultMe.authMode).toBe('accounts');
    expect(defaultMe.user).toBeNull();
    expect(defaultMe.code).toBe('UNAUTHORIZED');

    const prevAuthMode = process.env.AUTH_MODE;
    process.env.AUTH_MODE = 'accounts';
    try {
      const accountsCvsRes = await app.request('http://localhost/api/cvs');
      expect(accountsCvsRes.status).toBe(401);

      const accountsMeRes = await app.request('http://localhost/api/auth/me');
      expect(accountsMeRes.status).toBe(401);
      const accountsMe = (await accountsMeRes.json()) as {
        authMode?: string;
        user?: unknown;
      };
      expect(accountsMe.authMode).toBe('accounts');
      expect(accountsMe.user).toBeNull();
    } finally {
      if (prevAuthMode === undefined) {
        delete process.env.AUTH_MODE;
      } else {
        process.env.AUTH_MODE = prevAuthMode;
      }
    }
  });

  it('auto-revokes stale Elena Vance demo cookies in AUTH_MODE=local and returns clean Local Studio', async () => {
    const prevAuthMode = process.env.AUTH_MODE;
    try {
      const app = createApp();

      process.env.AUTH_MODE = 'accounts';
      const demoRes = await app.request('http://localhost/api/auth/demo', {
        method: 'POST',
      });
      expect(demoRes.status).toBe(200);
      const demoCookie = (demoRes.headers.get('Set-Cookie') ?? '').split(';')[0]!;
      expect(demoCookie).toContain('atelier_session=');

      const demoCvsRes = await app.request('http://localhost/api/cvs', {
        headers: { Cookie: demoCookie },
      });
      expect(demoCvsRes.status).toBe(200);
      const demoCvs = (await demoCvsRes.json()) as { cvs: Array<{ id: string }> };
      expect(demoCvs.cvs.length).toBeGreaterThan(0);

      process.env.AUTH_MODE = 'local';
      const meRes = await app.request('http://localhost/api/auth/me', {
        headers: { Cookie: demoCookie },
      });
      expect(meRes.status).toBe(200);

      const clearCookie = meRes.headers.get('Set-Cookie') ?? '';
      expect(clearCookie).toContain('atelier_session=');
      expect(clearCookie).toMatch(/Max-Age=0/i);
      expect(clearCookie).toMatch(/Expires=Thu, 01 Jan 1970/i);

      const meJson = (await meRes.json()) as {
        user?: { id: string; email: string } | null;
        authMode?: string;
        isDemo?: boolean;
      };
      expect(meJson.authMode).toBe('local');
      expect(meJson.isDemo).toBe(false);
      expect(meJson.user?.email).toBe(LOCAL_STUDIO_EMAIL);

      const localCvsRes = await app.request('http://localhost/api/cvs', {
        headers: { Cookie: demoCookie },
      });
      expect(localCvsRes.status).toBe(200);
      const localCvs = (await localCvsRes.json()) as { cvs: unknown[] };
      expect(localCvs.cvs).toHaveLength(0);

      const localDemoRes = await app.request('http://localhost/api/auth/demo', {
        method: 'POST',
      });
      expect(localDemoRes.status).toBe(200);
      const localDemoJson = (await localDemoRes.json()) as {
        user?: { email: string } | null;
        authMode?: string;
        isDemo?: boolean;
      };
      expect(localDemoJson.authMode).toBe('local');
      expect(localDemoJson.isDemo).toBe(false);
      expect(localDemoJson.user?.email).toBe(LOCAL_STUDIO_EMAIL);

      process.env.AUTH_MODE = 'accounts';
      const revokedMeRes = await app.request('http://localhost/api/auth/me', {
        headers: { Cookie: demoCookie },
      });
      expect(revokedMeRes.status).toBe(401);
    } finally {
      if (prevAuthMode === undefined) {
        delete process.env.AUTH_MODE;
      } else {
        process.env.AUTH_MODE = prevAuthMode;
      }
    }
  });

  it('supports demo session, logout revocation, and clean account registration in AUTH_MODE=accounts', async () => {
    const prevAuthMode = process.env.AUTH_MODE;
    process.env.AUTH_MODE = 'accounts';
    try {
      const app = createApp();

      const demoRes = await app.request('http://localhost/api/auth/demo', {
        method: 'POST',
      });
      expect(demoRes.status).toBe(200);
      const demoJson = (await demoRes.json()) as {
        isDemo?: boolean;
        authMode?: string;
        user?: { id: string } | null;
      };
      expect(demoJson.isDemo).toBe(true);
      expect(demoJson.authMode).toBe('accounts');
      expect(demoJson.user?.id).toBeTruthy();

      const demoCookie = (demoRes.headers.get('Set-Cookie') ?? '').split(';')[0]!;
      expect(demoCookie).toContain('atelier_session=');

      const meRes = await app.request('http://localhost/api/auth/me', {
        headers: { Cookie: demoCookie },
      });
      expect(meRes.status).toBe(200);
      const meJson = (await meRes.json()) as {
        isDemo?: boolean;
        authMode?: string;
        user?: { id: string } | null;
      };
      expect(meJson.isDemo).toBe(true);
      expect(meJson.authMode).toBe('accounts');
      expect(meJson.user?.id).toBe(demoJson.user?.id);

      const logoutRes = await app.request('http://localhost/api/auth/logout', {
        method: 'POST',
        headers: { Cookie: demoCookie },
      });
      expect(logoutRes.status).toBe(200);
      const logoutJson = (await logoutRes.json()) as { ok?: boolean; authMode?: string };
      expect(logoutJson.ok).toBe(true);
      expect(logoutJson.authMode).toBe('accounts');
      expect(logoutRes.headers.get('Set-Cookie') ?? '').toMatch(/Max-Age=0/i);

      const afterLogoutRes = await app.request('http://localhost/api/auth/me', {
        headers: { Cookie: demoCookie },
      });
      expect(afterLogoutRes.status).toBe(401);
      const afterLogoutJson = (await afterLogoutRes.json()) as {
        user?: unknown;
        isDemo?: boolean;
        authMode?: string;
      };
      expect(afterLogoutJson.user).toBeNull();
      expect(afterLogoutJson.isDemo).toBe(false);
      expect(afterLogoutJson.authMode).toBe('accounts');

      const regRes = await app.request('http://localhost/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Clean Studio User',
          email: 'clean-user@example.com',
          password: 'CleanPassword123!',
        }),
      });
      expect(regRes.status).toBe(201);
      const regCookie = (regRes.headers.get('Set-Cookie') ?? '').split(';')[0]!;
      expect(regCookie).toContain('atelier_session=');

      const regMeRes = await app.request('http://localhost/api/auth/me', {
        headers: { Cookie: regCookie },
      });
      expect(regMeRes.status).toBe(200);
      const regMeJson = (await regMeRes.json()) as {
        user?: { email: string } | null;
        isDemo?: boolean;
        authMode?: string;
      };
      expect(regMeJson.isDemo).toBe(false);
      expect(regMeJson.authMode).toBe('accounts');
      expect(regMeJson.user?.email).toBe('clean-user@example.com');

      const regCvsRes = await app.request('http://localhost/api/cvs', {
        headers: { Cookie: regCookie },
      });
      expect(regCvsRes.status).toBe(200);
      const regCvsJson = (await regCvsRes.json()) as { cvs: unknown[] };
      expect(regCvsJson.cvs).toHaveLength(0);
    } finally {
      if (prevAuthMode === undefined) {
        delete process.env.AUTH_MODE;
      } else {
        process.env.AUTH_MODE = prevAuthMode;
      }
    }
  });
});
