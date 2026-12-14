import crypto from 'node:crypto';
import { CareerProfileSchema, type SafeUser } from '@/types';
import { getDb, withTransaction } from '@/lib/db/client';
import { profilesRepo, settingsRepo, usersRepo } from '@/lib/db/repositories';
import { hashPassword } from './password';

export type AuthMode = 'local' | 'accounts';

export const LOCAL_STUDIO_EMAIL = 'local@ateliercv.local';
const LOCAL_STUDIO_NAME = 'Local Studio';
const DEMO_USER_EMAIL = 'demo@ateliercv.studio';
const EPHEMERAL_DEMO_EMAIL_PATTERN = 'demo-%@ephemeral.ateliercv.studio';
const EPHEMERAL_DEMO_EMAIL_REGEX = /^demo-.*@ephemeral\.ateliercv\.studio$/i;

type DemoCheckUser = SafeUser & { isEphemeral?: boolean };

function hasEphemeralFlag(userId: string): boolean {
  const db = getDb();
  const row = db
    .prepare('SELECT is_ephemeral FROM users WHERE id = ?')
    .get(userId) as { is_ephemeral?: unknown } | undefined;
  return Number(row?.is_ephemeral ?? 0) === 1;
}

/** Returns true when the user represents a seeded or ephemeral demo account. */
export function isDemoUser(user: DemoCheckUser | null | undefined): boolean {
  if (!user) {
    return false;
  }
  if (user.isEphemeral === true) {
    return true;
  }
  const normalizedEmail = user.email.trim().toLowerCase();
  if (
    normalizedEmail === DEMO_USER_EMAIL ||
    EPHEMERAL_DEMO_EMAIL_REGEX.test(normalizedEmail)
  ) {
    return true;
  }
  return user.isEphemeral === undefined && hasEphemeralFlag(user.id);
}

/** Resolves active auth mode (`accounts` in production/tests by default, `local` in dev unless configured). */
export function getAuthMode(): AuthMode {
  const configured = process.env.AUTH_MODE?.trim().toLowerCase();
  if (configured === 'accounts') {
    return 'accounts';
  }
  if (configured === 'local') {
    return 'local';
  }
  if (
    process.env.VITEST === 'true' ||
    process.env.NODE_ENV === 'test' ||
    process.env.NODE_ENV === 'production'
  ) {
    return 'accounts';
  }
  return 'local';
}

/** Returns true when single-user zero-login local studio mode is active. */
export function isLocalAuthMode(): boolean {
  return getAuthMode() === 'local';
}

function countNonDemoUsers(): number {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT COUNT(*) AS cnt
       FROM users
       WHERE is_ephemeral = 0
         AND lower(email) != ?
         AND lower(email) NOT LIKE ?`,
    )
    .get(DEMO_USER_EMAIL, EPHEMERAL_DEMO_EMAIL_PATTERN) as { cnt?: unknown } | undefined;
  return Number(row?.cnt ?? 0);
}

function findSingleNonDemoUser(): SafeUser | null {
  if (countNonDemoUsers() !== 1) {
    return null;
  }
  const db = getDb();
  const row = db
    .prepare(
      `SELECT id
       FROM users
       WHERE is_ephemeral = 0
         AND lower(email) != ?
         AND lower(email) NOT LIKE ?
       ORDER BY created_at ASC
       LIMIT 1`,
    )
    .get(DEMO_USER_EMAIL, EPHEMERAL_DEMO_EMAIL_PATTERN) as { id?: unknown } | undefined;

  if (!row || typeof row.id !== 'string' || !row.id) {
    return null;
  }
  const user = usersRepo.getById(row.id);
  return user && !isDemoUser(user) ? user : null;
}

/**
 * Returns the persistent single-user local studio account, adopting a sole existing
 * non-demo owner only when exactly one exists, and otherwise isolating `local@ateliercv.local`.
 */
export function getOrCreateLocalStudioUser(): SafeUser {
  const existingLocal = usersRepo.getByEmail(LOCAL_STUDIO_EMAIL);
  if (existingLocal) {
    return existingLocal;
  }

  const existingOwner = findSingleNonDemoUser();
  if (existingOwner) {
    return existingOwner;
  }

  return withTransaction(() => {
    const lockedLocal = usersRepo.getByEmail(LOCAL_STUDIO_EMAIL);
    if (lockedLocal) {
      return lockedLocal;
    }

    const lockedOwner = findSingleNonDemoUser();
    if (lockedOwner) {
      return lockedOwner;
    }

    const created = usersRepo.create({
      email: LOCAL_STUDIO_EMAIL,
      name: LOCAL_STUDIO_NAME,
      passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
      role: 'member',
      isEphemeral: false,
    });

    if (!profilesRepo.getByUserId(created.id)) {
      profilesRepo.upsert(created.id, CareerProfileSchema.parse({}));
    }
    settingsRepo.getOrCreate(created.id);

    return created;
  });
}
