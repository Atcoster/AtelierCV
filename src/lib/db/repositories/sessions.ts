import crypto from 'node:crypto';
import { getDb } from '../client';
import { type DbRow, nowIso, str } from './helpers';

export interface SessionRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  createdAt: string;
  lastSeenAt: string;
}

function mapSessionRow(row: DbRow): SessionRecord {
  return {
    id: str(row.id),
    userId: str(row.user_id),
    tokenHash: str(row.token_hash),
    expiresAt: str(row.expires_at),
    createdAt: str(row.created_at),
    lastSeenAt: str(row.last_seen_at),
  };
}

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

export const sessionsRepo = {
  create(userId: string, rawToken: string, ttlDays = 14): SessionRecord {
    const db = getDb();
    const id = crypto.randomUUID();
    const tokenHash = hashSessionToken(rawToken);
    const now = new Date();
    const expires = new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1000);

    db.prepare(
      `INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at, last_seen_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(id, userId, tokenHash, expires.toISOString(), now.toISOString(), now.toISOString());

    return {
      id,
      userId,
      tokenHash,
      expiresAt: expires.toISOString(),
      createdAt: now.toISOString(),
      lastSeenAt: now.toISOString(),
    };
  },

  getValidByRawToken(rawToken: string): SessionRecord | null {
    const db = getDb();
    const tokenHash = hashSessionToken(rawToken);
    const row = db
      .prepare('SELECT id, user_id, token_hash, expires_at, created_at, last_seen_at FROM sessions WHERE token_hash = ?')
      .get(tokenHash) as DbRow | undefined;

    if (!row) return null;
    const session = mapSessionRow(row);
    if (Date.parse(session.expiresAt) <= Date.now()) {
      db.prepare('DELETE FROM sessions WHERE id = ?').run(session.id);
      return null;
    }

    db.prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?').run(nowIso(), session.id);
    return session;
  },

  deleteByRawToken(rawToken: string): boolean {
    const db = getDb();
    const tokenHash = hashSessionToken(rawToken);
    const res = db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return Number(res.changes) > 0;
  },

  deleteAllForUser(userId: string): number {
    const db = getDb();
    const res = db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
    return Number(res.changes);
  },

  purgeExpired(): number {
    const db = getDb();
    const res = db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(nowIso());
    return Number(res.changes);
  },
};
