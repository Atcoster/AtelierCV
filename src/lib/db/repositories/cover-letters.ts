import crypto from 'node:crypto';
import {
  CoverLetterContentSchema,
  CoverLetterToneSchema,
  type CoverLetter,
  type CoverLetterContent,
  type CoverLetterTone,
} from '@/types';
import { getDb } from '../client';
import { boolFromInt, type DbRow, nowIso, optStr, parseJsonSafe, str } from './helpers';

function mapCoverLetterRow(row: DbRow): CoverLetter {
  const toneParsed = CoverLetterToneSchema.safeParse(str(row.tone, 'editorial'));
  const contentParsed = CoverLetterContentSchema.safeParse(
    parseJsonSafe(row.content_json, {}),
  );

  return {
    id: str(row.id),
    userId: str(row.user_id),
    cvId: optStr(row.cv_id),
    jobAnalysisId: optStr(row.job_analysis_id),
    title: str(row.title),
    recipientName: str(row.recipient_name),
    companyName: str(row.company_name),
    roleTitle: str(row.role_title),
    tone: toneParsed.success ? toneParsed.data : 'editorial',
    content: contentParsed.success
      ? contentParsed.data
      : CoverLetterContentSchema.parse({}),
    isDemo: boolFromInt(row.is_demo),
    createdAt: str(row.created_at),
    updatedAt: str(row.updated_at),
  };
}

export const coverLettersRepo = {
  listByUser(userId: string): CoverLetter[] {
    const db = getDb();
    const rows = db
      .prepare('SELECT * FROM cover_letters WHERE user_id = ? ORDER BY updated_at DESC')
      .all(userId) as DbRow[];
    return rows.map(mapCoverLetterRow);
  },

  getById(id: string, userId: string): CoverLetter | null {
    const db = getDb();
    const row = db
      .prepare('SELECT * FROM cover_letters WHERE id = ? AND user_id = ?')
      .get(id, userId) as DbRow | undefined;
    return row ? mapCoverLetterRow(row) : null;
  },

  create(
    userId: string,
    input: {
      id?: string;
      cvId?: string | null;
      jobAnalysisId?: string | null;
      title: string;
      recipientName?: string;
      companyName?: string;
      roleTitle?: string;
      tone?: CoverLetterTone;
      content: CoverLetterContent;
      isDemo?: boolean;
    },
  ): CoverLetter {
    const db = getDb();
    const id = input.id ?? crypto.randomUUID();
    const now = nowIso();
    const tone = CoverLetterToneSchema.parse(input.tone ?? 'editorial');
    const content = CoverLetterContentSchema.parse(input.content);

    db.prepare(
      `INSERT INTO cover_letters (
        id, user_id, cv_id, job_analysis_id, title, recipient_name,
        company_name, role_title, tone, content_json, is_demo, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      userId,
      input.cvId ?? null,
      input.jobAnalysisId ?? null,
      input.title.trim(),
      (input.recipientName ?? '').trim(),
      (input.companyName ?? '').trim(),
      (input.roleTitle ?? '').trim(),
      tone,
      JSON.stringify(content),
      input.isDemo ? 1 : 0,
      now,
      now,
    );

    return this.getById(id, userId)!;
  },

  update(
    id: string,
    userId: string,
    patch: {
      cvId?: string | null;
      jobAnalysisId?: string | null;
      title?: string;
      recipientName?: string;
      companyName?: string;
      roleTitle?: string;
      tone?: CoverLetterTone;
      content?: CoverLetterContent;
    },
  ): CoverLetter | null {
    const existing = this.getById(id, userId);
    if (!existing) return null;

    const db = getDb();
    const now = nowIso();
    const nextTone = patch.tone ? CoverLetterToneSchema.parse(patch.tone) : existing.tone;
    const nextContent = patch.content
      ? CoverLetterContentSchema.parse(patch.content)
      : existing.content;

    db.prepare(
      `UPDATE cover_letters
       SET cv_id = ?, job_analysis_id = ?, title = ?, recipient_name = ?,
           company_name = ?, role_title = ?, tone = ?, content_json = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
    ).run(
      patch.cvId !== undefined ? patch.cvId : existing.cvId,
      patch.jobAnalysisId !== undefined ? patch.jobAnalysisId : existing.jobAnalysisId,
      patch.title !== undefined ? patch.title.trim() : existing.title,
      patch.recipientName !== undefined ? patch.recipientName.trim() : existing.recipientName,
      patch.companyName !== undefined ? patch.companyName.trim() : existing.companyName,
      patch.roleTitle !== undefined ? patch.roleTitle.trim() : existing.roleTitle,
      nextTone,
      JSON.stringify(nextContent),
      now,
      id,
      userId,
    );

    return this.getById(id, userId);
  },

  remove(id: string, userId: string): boolean {
    const db = getDb();
    const res = db
      .prepare('DELETE FROM cover_letters WHERE id = ? AND user_id = ?')
      .run(id, userId);
    return Number(res.changes) > 0;
  },
};
