import crypto from 'node:crypto';
import {
  ApplicationPrioritySchema,
  ApplicationStatusSchema,
  type JobApplication,
} from '@/types';
import { getDb } from '../../client';
import { type DbRow, nowIso } from '../helpers';
import {
  mapApplicationRow,
  type CreateApplicationInput,
  type UpdateApplicationPatch,
} from './mappers';

function listByUser(userId: string): JobApplication[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM applications WHERE user_id = ? ORDER BY updated_at DESC')
    .all(userId) as DbRow[];
  return rows.map(mapApplicationRow);
}

function getById(id: string, userId: string): JobApplication | null {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM applications WHERE id = ? AND user_id = ?')
    .get(id, userId) as DbRow | undefined;
  return row ? mapApplicationRow(row) : null;
}

function create(userId: string, input: CreateApplicationInput): JobApplication {
  const db = getDb();
  const id = input.id ?? crypto.randomUUID();
  const now = nowIso();
  const status = ApplicationStatusSchema.parse(input.status ?? 'saved');
  const priority = ApplicationPrioritySchema.parse(input.priority ?? 'medium');

  db.prepare(
    `INSERT INTO applications (
      id, user_id, cv_id, cover_letter_id, job_analysis_id,
      company_name, role_title, location, job_url, status,
      applied_at, follow_up_at, salary_range, notes,
      recruiter_name, recruiter_email, next_step, priority,
      is_demo, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    userId,
    input.cvId ?? null,
    input.coverLetterId ?? null,
    input.jobAnalysisId ?? null,
    input.companyName.trim(),
    input.roleTitle.trim(),
    (input.location ?? '').trim(),
    input.jobUrl ?? null,
    status,
    input.appliedAt ?? null,
    input.followUpAt ?? null,
    (input.salaryRange ?? '').trim(),
    input.notes ?? '',
    (input.recruiterName ?? '').trim(),
    (input.recruiterEmail ?? '').trim(),
    (input.nextStep ?? '').trim(),
    priority,
    input.isDemo ? 1 : 0,
    now,
    now,
  );

  return getById(id, userId)!;
}

function update(
  id: string,
  userId: string,
  patch: UpdateApplicationPatch,
): JobApplication | null {
  const existing = getById(id, userId);
  if (!existing) return null;

  const db = getDb();
  const now = nowIso();
  const nextStatus = patch.status
    ? ApplicationStatusSchema.parse(patch.status)
    : existing.status;
  const nextPriority = patch.priority
    ? ApplicationPrioritySchema.parse(patch.priority)
    : existing.priority;

  db.prepare(
    `UPDATE applications
     SET cv_id = ?, cover_letter_id = ?, job_analysis_id = ?,
         company_name = ?, role_title = ?, location = ?, job_url = ?,
         status = ?, applied_at = ?, follow_up_at = ?, salary_range = ?,
         notes = ?, recruiter_name = ?, recruiter_email = ?,
         next_step = ?, priority = ?, updated_at = ?
     WHERE id = ? AND user_id = ?`,
  ).run(
    patch.cvId !== undefined ? patch.cvId : existing.cvId,
    patch.coverLetterId !== undefined ? patch.coverLetterId : existing.coverLetterId,
    patch.jobAnalysisId !== undefined ? patch.jobAnalysisId : existing.jobAnalysisId,
    patch.companyName !== undefined ? patch.companyName.trim() : existing.companyName,
    patch.roleTitle !== undefined ? patch.roleTitle.trim() : existing.roleTitle,
    patch.location !== undefined ? patch.location.trim() : existing.location,
    patch.jobUrl !== undefined ? patch.jobUrl : existing.jobUrl,
    nextStatus,
    patch.appliedAt !== undefined ? patch.appliedAt : existing.appliedAt,
    patch.followUpAt !== undefined ? patch.followUpAt : existing.followUpAt,
    patch.salaryRange !== undefined ? patch.salaryRange.trim() : existing.salaryRange,
    patch.notes !== undefined ? patch.notes : existing.notes,
    patch.recruiterName !== undefined ? patch.recruiterName.trim() : existing.recruiterName,
    patch.recruiterEmail !== undefined ? patch.recruiterEmail.trim() : existing.recruiterEmail,
    patch.nextStep !== undefined ? patch.nextStep.trim() : existing.nextStep,
    nextPriority,
    now,
    id,
    userId,
  );

  return getById(id, userId);
}

function reassignStatus(
  userId: string,
  fromStatus: string | string[],
  toStatus: string,
): number {
  const rawList = Array.isArray(fromStatus) ? fromStatus : [fromStatus];
  const to = ApplicationStatusSchema.parse(toStatus);
  const sources = Array.from(
    new Set(rawList.map((item) => ApplicationStatusSchema.parse(item))),
  ).filter((item) => item !== to);
  if (sources.length === 0) return 0;

  const db = getDb();
  const now = nowIso();
  const placeholders = sources.map(() => '?').join(', ');
  const res = db
    .prepare(
      `UPDATE applications SET status = ?, updated_at = ? WHERE user_id = ? AND status IN (${placeholders})`,
    )
    .run(to, now, userId, ...sources);
  return Number(res.changes);
}

function remove(id: string, userId: string): boolean {
  const db = getDb();
  const res = db
    .prepare('DELETE FROM applications WHERE id = ? AND user_id = ?')
    .run(id, userId);
  return Number(res.changes) > 0;
}

export const applicationsRepo = {
  listByUser,
  getById,
  create,
  update,
  reassignStatus,
  remove,
};
