import crypto from 'node:crypto';
import {
  ATSReportSchema,
  CareerProfileSchema,
  CVDesignConfigSchema,
  type CVDocument,
} from '@/types';
import { getDb } from '../../client';
import { type DbRow, nowIso } from '../helpers';
import { mapCvRow, type CreateCvInput, type UpdateCvPatch } from './mappers';

export function listCvsByUser(userId: string): CVDocument[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM cv_documents WHERE user_id = ? ORDER BY updated_at DESC')
    .all(userId) as DbRow[];
  return rows.map(mapCvRow);
}

export function getCvById(id: string, userId: string): CVDocument | null {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM cv_documents WHERE id = ? AND user_id = ?')
    .get(id, userId) as DbRow | undefined;
  return row ? mapCvRow(row) : null;
}

export function createCv(userId: string, input: CreateCvInput): CVDocument {
  const db = getDb();
  const id = input.id ?? crypto.randomUUID();
  const now = nowIso();
  const profileSnapshot = CareerProfileSchema.parse(input.profileSnapshot);
  const designConfig = CVDesignConfigSchema.parse({
    ...input.designConfig,
    templateId: input.templateId,
  });
  const atsReport = input.atsReport ? ATSReportSchema.parse(input.atsReport) : null;

  db.prepare(
    `INSERT INTO cv_documents (
      id, user_id, profile_id, title, target_role, target_company, template_id,
      profile_snapshot_json, design_config_json, ats_report_json,
      job_analysis_id, is_demo, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    userId,
    input.profileId ?? null,
    input.title.trim(),
    (input.targetRole ?? '').trim(),
    (input.targetCompany ?? '').trim(),
    input.templateId,
    JSON.stringify(profileSnapshot),
    JSON.stringify(designConfig),
    atsReport ? JSON.stringify(atsReport) : null,
    input.jobAnalysisId ?? null,
    input.isDemo ? 1 : 0,
    now,
    now,
  );

  return getCvById(id, userId)!;
}

export function duplicateCv(id: string, userId: string): CVDocument | null {
  const source = getCvById(id, userId);
  if (!source) return null;

  return createCv(userId, {
    profileId: source.profileId ?? null,
    title: `${source.title} (Copy)`,
    targetRole: source.targetRole,
    targetCompany: source.targetCompany,
    templateId: source.templateId,
    profileSnapshot: source.profileSnapshot,
    designConfig: source.designConfig,
    atsReport: source.atsReport,
    jobAnalysisId: source.jobAnalysisId,
    isDemo: false,
  });
}

export function updateCv(
  id: string,
  userId: string,
  patch: UpdateCvPatch,
): CVDocument | null {
  const existing = getCvById(id, userId);
  if (!existing) return null;

  const db = getDb();
  const now = nowIso();
  const nextTitle = patch.title !== undefined ? patch.title.trim() : existing.title;
  const nextRole = patch.targetRole !== undefined ? patch.targetRole.trim() : existing.targetRole;
  const nextCompany =
    patch.targetCompany !== undefined ? patch.targetCompany.trim() : existing.targetCompany;
  const nextTemplateId = patch.templateId ?? existing.templateId;
  const nextProfile = patch.profileSnapshot
    ? CareerProfileSchema.parse(patch.profileSnapshot)
    : existing.profileSnapshot;
  const nextDesign = patch.designConfig
    ? CVDesignConfigSchema.parse({ ...patch.designConfig, templateId: nextTemplateId })
    : existing.designConfig;
  const nextAts =
    patch.atsReport !== undefined
      ? patch.atsReport
        ? ATSReportSchema.parse(patch.atsReport)
        : null
      : existing.atsReport;
  const nextJobId =
    patch.jobAnalysisId !== undefined ? patch.jobAnalysisId : existing.jobAnalysisId;

  db.prepare(
    `UPDATE cv_documents
     SET title = ?, target_role = ?, target_company = ?, template_id = ?,
         profile_snapshot_json = ?, design_config_json = ?, ats_report_json = ?,
         job_analysis_id = ?, updated_at = ?
     WHERE id = ? AND user_id = ?`,
  ).run(
    nextTitle,
    nextRole,
    nextCompany,
    nextTemplateId,
    JSON.stringify(nextProfile),
    JSON.stringify(nextDesign),
    nextAts ? JSON.stringify(nextAts) : null,
    nextJobId,
    now,
    id,
    userId,
  );

  return getCvById(id, userId);
}

export function removeCv(id: string, userId: string): boolean {
  const db = getDb();
  const res = db.prepare('DELETE FROM cv_documents WHERE id = ? AND user_id = ?').run(id, userId);
  return Number(res.changes) > 0;
}
