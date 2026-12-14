import crypto from 'node:crypto';
import {
  CareerProfileSchema,
  type CareerProfile,
  type CareerProfileRecord,
  type ProfileSummary,
} from '@/types';
import { getDb, withTransaction } from '../client';
import { type DbRow, nowIso, num, parseJsonSafe, str } from './helpers';

const PROFILE_COLS =
  'id, user_id, label, is_active, profile_json, completeness_score, created_at, updated_at';

export function calculateProfileCompleteness(profile: CareerProfile): number {
  let score = 0;
  if (profile.personalDetails.fullName.trim()) score += 12;
  if (profile.personalDetails.email.trim()) score += 8;
  if (profile.personalDetails.location.trim()) score += 5;
  if (profile.headline.trim()) score += 10;
  if (profile.summary.trim().length >= 40) score += 15;
  if (profile.workExperience.length > 0) score += 20;
  if (profile.education.length > 0) score += 10;
  if (profile.skills.length >= 3) score += 10;
  if (profile.projects.length > 0 || profile.certifications.length > 0) score += 5;
  if (profile.languages.length > 0 || profile.volunteer.length > 0) score += 5;
  return Math.min(100, score);
}

function mapProfileRow(row: DbRow): CareerProfileRecord {
  const parsed = CareerProfileSchema.safeParse(parseJsonSafe(row.profile_json, {}));
  return {
    id: str(row.id),
    userId: str(row.user_id),
    label: str(row.label),
    isActive: num(row.is_active, 1) === 1,
    profile: parsed.success ? parsed.data : CareerProfileSchema.parse({}),
    completenessScore: num(row.completeness_score, 0),
    createdAt: str(row.created_at),
    updatedAt: str(row.updated_at),
  };
}

function toSummary(record: CareerProfileRecord): ProfileSummary {
  return {
    id: record.id,
    label: record.label,
    fullName: record.profile.personalDetails.fullName,
    email: record.profile.personalDetails.email,
    headline: record.profile.headline,
    completenessScore: record.completenessScore,
    isActive: record.isActive,
    workCount: record.profile.workExperience.length,
    skillsCount: record.profile.skills.length,
    updatedAt: record.updatedAt,
  };
}

export const profilesRepo = {
  getByUserId(userId: string): CareerProfileRecord | null {
    const db = getDb();
    const row = db
      .prepare(
        `SELECT ${PROFILE_COLS} FROM career_profiles WHERE user_id = ? ORDER BY is_active DESC, updated_at DESC LIMIT 1`,
      )
      .get(userId) as DbRow | undefined;
    return row ? mapProfileRow(row) : null;
  },

  getById(userId: string, profileId: string): CareerProfileRecord | null {
    const db = getDb();
    const row = db
      .prepare(`SELECT ${PROFILE_COLS} FROM career_profiles WHERE id = ? AND user_id = ?`)
      .get(profileId, userId) as DbRow | undefined;
    return row ? mapProfileRow(row) : null;
  },

  listByUserId(userId: string): ProfileSummary[] {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT ${PROFILE_COLS} FROM career_profiles WHERE user_id = ? ORDER BY is_active DESC, updated_at DESC`,
      )
      .all(userId) as DbRow[];
    return rows.map((row) => toSummary(mapProfileRow(row)));
  },

  create(
    userId: string,
    input: { label?: string; profile?: CareerProfile; activate?: boolean } = {},
  ): CareerProfileRecord {
    return withTransaction(() => {
      const db = getDb();
      const now = nowIso();
      const normalized = CareerProfileSchema.parse({ ...(input.profile ?? {}), updatedAt: now });
      const completeness = calculateProfileCompleteness(normalized);
      const label = input.label?.trim() || normalized.personalDetails.fullName.trim() || '';
      const countRow = db
        .prepare('SELECT COUNT(*) AS cnt FROM career_profiles WHERE user_id = ?')
        .get(userId) as DbRow | undefined;
      const shouldActivate = input.activate !== false || num(countRow?.cnt, 0) === 0;
      if (shouldActivate) db.prepare('UPDATE career_profiles SET is_active = 0 WHERE user_id = ?').run(userId);
      const id = crypto.randomUUID();
      db.prepare(
        `INSERT INTO career_profiles (id, user_id, label, is_active, profile_json, completeness_score, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(id, userId, label, shouldActivate ? 1 : 0, JSON.stringify(normalized), completeness, now, now);
      return this.getById(userId, id)!;
    });
  },

  upsert(
    userId: string,
    profileInput: CareerProfile,
    options?: { profileId?: string; label?: string },
  ): CareerProfileRecord {
    return withTransaction(() => {
      const db = getDb();
      const now = nowIso();
      const normalized = CareerProfileSchema.parse({ ...profileInput, updatedAt: now });
      const completeness = calculateProfileCompleteness(normalized);
      const json = JSON.stringify(normalized);
      const existing = options?.profileId ? this.getById(userId, options.profileId) : this.getByUserId(userId);
      if (options?.profileId && !existing) throw new Error('Target career profile not found for user.');
      if (existing) {
        const nextLabel =
          (options?.label !== undefined ? options.label.trim() : existing.label.trim()) ||
          normalized.personalDetails.fullName.trim() ||
          '';
        db.prepare(
          'UPDATE career_profiles SET label = ?, profile_json = ?, completeness_score = ?, updated_at = ? WHERE id = ? AND user_id = ?',
        ).run(nextLabel, json, completeness, now, existing.id, userId);
        return { ...existing, label: nextLabel, profile: normalized, completenessScore: completeness, updatedAt: now };
      }
      const id = crypto.randomUUID();
      const label = options?.label?.trim() || normalized.personalDetails.fullName.trim() || '';
      db.prepare(
        `INSERT INTO career_profiles (id, user_id, label, is_active, profile_json, completeness_score, created_at, updated_at)
         VALUES (?, ?, ?, 1, ?, ?, ?, ?)`,
      ).run(id, userId, label, json, completeness, now, now);
      return { id, userId, label, isActive: true, profile: normalized, completenessScore: completeness, createdAt: now, updatedAt: now };
    });
  },

  setActive(userId: string, profileId: string): CareerProfileRecord | null {
    return withTransaction(() => {
      const target = this.getById(userId, profileId);
      if (!target) return null;
      const db = getDb();
      db.prepare('UPDATE career_profiles SET is_active = 0 WHERE user_id = ?').run(userId);
      db.prepare('UPDATE career_profiles SET is_active = 1 WHERE id = ? AND user_id = ?').run(profileId, userId);
      return this.getById(userId, profileId);
    });
  },

  rename(userId: string, profileId: string, label: string): CareerProfileRecord | null {
    const db = getDb();
    const res = db
      .prepare('UPDATE career_profiles SET label = ?, updated_at = ? WHERE id = ? AND user_id = ?')
      .run(label.trim(), nowIso(), profileId, userId);
    return Number(res.changes) > 0 ? this.getById(userId, profileId) : null;
  },

  deleteById(
    userId: string,
    profileId: string,
  ): { deleted: boolean; reason?: 'not_found' | 'last_profile'; activeProfile?: CareerProfileRecord | null } {
    return withTransaction(() => {
      const target = this.getById(userId, profileId);
      if (!target) return { deleted: false, reason: 'not_found' };
      const db = getDb();
      const countRow = db
        .prepare('SELECT COUNT(*) AS cnt FROM career_profiles WHERE user_id = ?')
        .get(userId) as DbRow | undefined;
      if (num(countRow?.cnt, 0) <= 1) return { deleted: false, reason: 'last_profile' };
      db.prepare('DELETE FROM career_profiles WHERE id = ? AND user_id = ?').run(profileId, userId);
      if (target.isActive) {
        const nextRow = db
          .prepare('SELECT id FROM career_profiles WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1')
          .get(userId) as DbRow | undefined;
        if (nextRow?.id) {
          db.prepare('UPDATE career_profiles SET is_active = 1 WHERE id = ? AND user_id = ?').run(str(nextRow.id), userId);
        }
      }
      return { deleted: true, activeProfile: this.getByUserId(userId) };
    });
  },

  deleteByUserId(userId: string): boolean {
    const db = getDb();
    const res = db.prepare('DELETE FROM career_profiles WHERE user_id = ?').run(userId);
    return Number(res.changes) > 0;
  },
};
