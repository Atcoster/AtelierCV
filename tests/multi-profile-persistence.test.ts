import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import { closeDb, getDb, getDbSchemaVersion } from '@/lib/db/client';
import { profilesRepo } from '@/lib/db/repositories';
import { clearRateLimitBuckets } from '@/lib/security/rate-limit';
import { createApp } from '@/server/app';
import { CareerProfileSchema, type CareerProfile, type ProfileSummary } from '@/types';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-multi-profile-'));
const dbPath = path.join(tempDir, 'multi-profile.db');
const preV7DbPath = path.join(tempDir, 'pre-v7.db');
let savedDbPath: string | undefined;

function makeProfile(fullName: string, headline: string): CareerProfile {
  const slug = fullName.toLowerCase().replace(/\s+/g, '.');
  return CareerProfileSchema.parse({
    personalDetails: { fullName, email: `${slug}@ateliercv.test` },
    headline,
    summary: `${fullName} — ${headline} with verified cross-functional delivery experience.`,
  });
}

async function reqJson(
  app: ReturnType<typeof createApp>,
  url: string,
  method: string,
  cookie: string,
  body?: unknown,
): Promise<Response> {
  const headers: Record<string, string> = { Cookie: cookie };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return app.request(url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
}

async function registerUser(
  app: ReturnType<typeof createApp>,
  email: string,
  name: string,
): Promise<{ userId: string; cookie: string }> {
  const res = await app.request('http://localhost/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password: 'StrongPassword123!' }),
  });
  expect(res.status).toBe(201);
  const data = (await res.json()) as { user: { id: string } };
  const cookie = (res.headers.get('Set-Cookie') ?? '').split(';')[0] ?? '';
  expect(cookie).toContain('atelier_session=');
  return { userId: data.user.id, cookie };
}

beforeAll(() => {
  savedDbPath = process.env.ATELIER_DB_PATH;
  process.env.ATELIER_DB_PATH = dbPath;
  getDb();
});

afterEach(() => {
  clearRateLimitBuckets();
  vi.restoreAllMocks();
});

afterAll(() => {
  closeDb();
  if (savedDbPath === undefined) delete process.env.ATELIER_DB_PATH;
  else process.env.ATELIER_DB_PATH = savedDbPath;
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('Multi-Person Career Profiles & Auto-Save Persistence', () => {
  it('migrates pre-v7 SQLite DB preserving row as active, dropping UNIQUE(user_id), adding cv_documents.profile_id, and stays idempotent', () => {
    closeDb();
    const rawDb = new DatabaseSync(preV7DbPath);
    rawDb.exec(`
      CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'member', is_ephemeral INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE TABLE career_profiles (id TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE, profile_json TEXT NOT NULL, completeness_score INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE cv_documents (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, title TEXT NOT NULL, target_role TEXT NOT NULL DEFAULT '', target_company TEXT NOT NULL DEFAULT '', template_id TEXT NOT NULL, profile_snapshot_json TEXT NOT NULL, design_config_json TEXT NOT NULL, ats_report_json TEXT, job_analysis_id TEXT, is_demo INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
      PRAGMA user_version = 6;
    `);
    const now = new Date().toISOString();
    rawDb.prepare('INSERT INTO users (id, email, name, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)').run('u-legacy', 'legacy@ateliercv.test', 'Alice Legacy', 'hash', now, now);
    rawDb.prepare('INSERT INTO career_profiles (id, user_id, profile_json, completeness_score, updated_at, created_at) VALUES (?, ?, ?, ?, ?, ?)').run('p-legacy', 'u-legacy', JSON.stringify(makeProfile('Alice Legacy', 'Staff Designer')), 50, now, now);
    rawDb.close();

    process.env.ATELIER_DB_PATH = preV7DbPath;
    const migratedDb = getDb();
    expect(getDbSchemaVersion()).toBe(9);

    const legacyRow = migratedDb.prepare('SELECT id, label, is_active FROM career_profiles WHERE id = ?').get('p-legacy') as { id: string; label: string; is_active: number };
    expect(legacyRow).toEqual({ id: 'p-legacy', label: 'Alice Legacy', is_active: 1 });

    const second = profilesRepo.create('u-legacy', { label: 'Bob Second', profile: makeProfile('Bob Second', 'Architect') });
    expect(second.isActive).toBe(true);
    expect(profilesRepo.listByUserId('u-legacy')).toHaveLength(2);

    const cvCols = migratedDb.prepare('PRAGMA table_info(cv_documents)').all() as Array<{ name: string }>;
    expect(cvCols.some((col) => col.name === 'profile_id')).toBe(true);

    closeDb();
    process.env.ATELIER_DB_PATH = dbPath;
    getDb();
    closeDb();
    getDb();
    expect(getDbSchemaVersion()).toBe(9);
  });

  it('supports profile CRUD, activation, LAST_PROFILE guard, and auto-activation on active delete', async () => {
    const app = createApp();
    const userA = await registerUser(app, 'alice-crud@ateliercv.test', 'Alice Primary');

    const list1 = await reqJson(app, 'http://localhost/api/profiles', 'GET', userA.cookie);
    expect(list1.status).toBe(200);
    const list1Json = (await list1.json()) as { profiles: ProfileSummary[]; activeProfileId: string };
    expect(list1Json.profiles).toHaveLength(1);
    expect(list1Json.profiles[0]?.email).toBe('alice-crud@ateliercv.test');
    const firstId = list1Json.activeProfileId;

    const delLast = await reqJson(app, `http://localhost/api/profiles/${firstId}`, 'DELETE', userA.cookie);
    expect(delLast.status).toBe(400);
    expect(((await delLast.json()) as { code: string }).code).toBe('LAST_PROFILE');

    const createdRes = await reqJson(app, 'http://localhost/api/profiles', 'POST', userA.cookie, {
      label: 'Maria Lopez',
      profile: makeProfile('Maria Lopez', 'Product Lead'),
      activate: true,
    });
    expect(createdRes.status).toBe(201);
    const createdJson = (await createdRes.json()) as { profileId: string; profiles: ProfileSummary[] };
    expect(createdJson.profiles).toHaveLength(2);
    const list2 = await reqJson(app, 'http://localhost/api/profiles', 'GET', userA.cookie);
    expect(list2.status).toBe(200);
    const list2Json = (await list2.json()) as { profiles: ProfileSummary[] };
    expect(list2Json.profiles.map((p) => p.email)).toContain('maria.lopez@ateliercv.test');
    const secondId = createdJson.profileId;

    const patchRes = await reqJson(app, `http://localhost/api/profiles/${secondId}`, 'PATCH', userA.cookie, { label: 'Maria Senior' });
    expect(patchRes.status).toBe(200);
    expect(((await patchRes.json()) as { record: { label: string } }).record.label).toBe('Maria Senior');

    const actFirst = await reqJson(app, `http://localhost/api/profiles/${firstId}/activate`, 'POST', userA.cookie);
    expect(actFirst.status).toBe(200);
    expect(((await actFirst.json()) as { profileId: string }).profileId).toBe(firstId);

    const delActive = await reqJson(app, `http://localhost/api/profiles/${firstId}`, 'DELETE', userA.cookie);
    expect(delActive.status).toBe(200);
    const delJson = (await delActive.json()) as { deleted: boolean; activeProfileId: string; profiles: ProfileSummary[] };
    expect(delJson.deleted).toBe(true);
    expect(delJson.activeProfileId).toBe(secondId);
    expect(delJson.profiles).toHaveLength(1);
    expect(delJson.profiles[0]?.isActive).toBe(true);
  });

  it('enforces tenant isolation, targets active profile on GET/PUT /api/profile, persists immediately, and links CVs to active profileId', async () => {
    const app = createApp();
    const userA = await registerUser(app, 'tenant-a@ateliercv.test', 'Alice Owner');
    const userB = await registerUser(app, 'tenant-b@ateliercv.test', 'Bob Intruder');

    const firstAId = ((await (await reqJson(app, 'http://localhost/api/profiles', 'GET', userA.cookie)).json()) as { activeProfileId: string }).activeProfileId;
    const createMaria = await reqJson(app, 'http://localhost/api/profiles', 'POST', userA.cookie, {
      label: 'Maria Client',
      profile: makeProfile('Maria Client', 'UX Researcher'),
      activate: true,
    });
    const mariaId = ((await createMaria.json()) as { profileId: string }).profileId;

    expect((await reqJson(app, `http://localhost/api/profiles/${mariaId}/activate`, 'POST', userB.cookie)).status).toBe(404);
    expect((await reqJson(app, `http://localhost/api/profiles/${mariaId}`, 'PATCH', userB.cookie, { label: 'Stolen' })).status).toBe(404);
    expect((await reqJson(app, `http://localhost/api/profiles/${mariaId}`, 'DELETE', userB.cookie)).status).toBe(404);
    expect((await reqJson(app, `http://localhost/api/profile?profileId=${mariaId}`, 'GET', userB.cookie)).status).toBe(404);
    expect((await reqJson(app, `http://localhost/api/profile?profileId=${mariaId}`, 'PUT', userB.cookie, makeProfile('Bad', 'Bad'))).status).toBe(404);

    const putRes = await reqJson(app, 'http://localhost/api/profile', 'PUT', userA.cookie, makeProfile('Maria Updated', 'Principal Researcher'));
    expect(putRes.status).toBe(200);
    expect(((await putRes.json()) as { profileId: string }).profileId).toBe(mariaId);
    expect(profilesRepo.getById(userA.userId, mariaId)?.profile.personalDetails.fullName).toBe('Maria Updated');

    await reqJson(app, `http://localhost/api/profiles/${firstAId}/activate`, 'POST', userA.cookie);
    const getFirst = (await (await reqJson(app, 'http://localhost/api/profile', 'GET', userA.cookie)).json()) as { profileId: string; profile: CareerProfile };
    expect(getFirst.profileId).toBe(firstAId);
    expect(getFirst.profile.personalDetails.fullName).toBe('Alice Owner');

    await reqJson(app, `http://localhost/api/profiles/${mariaId}/activate`, 'POST', userA.cookie);
    const getMaria = (await (await reqJson(app, 'http://localhost/api/profile', 'GET', userA.cookie)).json()) as { profileId: string; profile: CareerProfile };
    expect(getMaria.profileId).toBe(mariaId);
    expect(getMaria.profile.personalDetails.fullName).toBe('Maria Updated');

    const cvRes = await reqJson(app, 'http://localhost/api/cvs', 'POST', userA.cookie, { title: 'Maria Manual CV' });
    expect(cvRes.status).toBe(201);
    expect(((await cvRes.json()) as { cv: { profileId?: string | null } }).cv.profileId).toBe(mariaId);

    const genRes = await reqJson(app, 'http://localhost/api/cvs/generate', 'POST', userA.cookie, { title: 'Maria Generated CV' });
    expect(genRes.status).toBe(201);
    expect(((await genRes.json()) as { cv: { profileId?: string | null } }).cv.profileId).toBe(mariaId);
  });
});
