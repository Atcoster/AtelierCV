import crypto from 'node:crypto';
import type { SafeUser } from '@/types';
import { getDb } from '../client';
import { type DbRow, nowIso, str } from './helpers';

export interface UserWithSecret extends SafeUser {
  passwordHash: string;
}

function mapUserRow(row: DbRow): UserWithSecret {
  return {
    id: str(row.id),
    email: str(row.email),
    name: str(row.name),
    role: str(row.role, 'member') === 'admin' ? 'admin' : 'member',
    passwordHash: str(row.password_hash),
    createdAt: str(row.created_at),
    updatedAt: str(row.updated_at),
  };
}

export function toSafeUser(user: UserWithSecret): SafeUser {
  const { passwordHash: _ignored, ...safe } = user;
  void _ignored;
  return safe;
}

export const usersRepo = {
  getById(id: string): SafeUser | null {
    const db = getDb();
    const row = db
      .prepare('SELECT id, email, name, role, password_hash, created_at, updated_at FROM users WHERE id = ?')
      .get(id) as DbRow | undefined;
    return row ? toSafeUser(mapUserRow(row)) : null;
  },

  getByEmailWithSecret(email: string): UserWithSecret | null {
    const db = getDb();
    const row = db
      .prepare('SELECT id, email, name, role, password_hash, created_at, updated_at FROM users WHERE email = ? COLLATE NOCASE')
      .get(email.trim()) as DbRow | undefined;
    return row ? mapUserRow(row) : null;
  },

  getByEmail(email: string): SafeUser | null {
    const user = this.getByEmailWithSecret(email);
    return user ? toSafeUser(user) : null;
  },

  create(input: {
    id?: string;
    email: string;
    name: string;
    passwordHash: string;
    role?: 'member' | 'admin';
    isEphemeral?: boolean;
  }): SafeUser {
    const db = getDb();
    const id = input.id ?? crypto.randomUUID();
    const now = nowIso();
    const role = input.role ?? 'member';
    const isEphemeral = input.isEphemeral ? 1 : 0;

    db.prepare(
      `INSERT INTO users (id, email, name, password_hash, role, is_ephemeral, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      input.email.trim().toLowerCase(),
      input.name.trim(),
      input.passwordHash,
      role,
      isEphemeral,
      now,
      now,
    );

    return {
      id,
      email: input.email.trim().toLowerCase(),
      name: input.name.trim(),
      role,
      createdAt: now,
      updatedAt: now,
    };
  },

  updateProfile(id: string, input: { name?: string; passwordHash?: string }): SafeUser | null {
    const db = getDb();
    const existing = db
      .prepare('SELECT id, email, name, role, password_hash, created_at, updated_at FROM users WHERE id = ?')
      .get(id) as DbRow | undefined;
    if (!existing) return null;

    const now = nowIso();
    const nextName = input.name !== undefined ? input.name.trim() : str(existing.name);
    const nextHash = input.passwordHash !== undefined ? input.passwordHash : str(existing.password_hash);

    db.prepare('UPDATE users SET name = ?, password_hash = ?, updated_at = ? WHERE id = ?').run(
      nextName,
      nextHash,
      now,
      id,
    );

    return this.getById(id);
  },

  deleteById(id: string): boolean {
    const db = getDb();
    const res = db.prepare('DELETE FROM users WHERE id = ?').run(id);
    return Number(res.changes) > 0;
  },

  pruneExpiredEphemeral(maxAgeHours = 24): number {
    const db = getDb();
    const cutoffIso = new Date(Date.now() - maxAgeHours * 60 * 60 * 1000).toISOString();
    const res = db
      .prepare(
        `DELETE FROM users
         WHERE (is_ephemeral = 1 OR email LIKE 'demo-%@ephemeral.ateliercv.studio')
           AND created_at < ?`,
      )
      .run(cutoffIso);
    return Number(res.changes);
  },
};
