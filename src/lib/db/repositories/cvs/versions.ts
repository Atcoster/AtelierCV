import crypto from 'node:crypto';
import type { CVDocument, CVVersion } from '@/types';
import { getDb, withTransaction } from '../../client';
import { type DbRow, nowIso, num } from '../helpers';
import { getCvById, updateCv } from './documents';
import { mapVersionRow } from './mappers';

export function createCvVersion(cvId: string, userId: string, label: string): CVVersion | null {
  return withTransaction(() => {
    const cv = getCvById(cvId, userId);
    if (!cv) return null;

    const db = getDb();
    const maxRow = db
      .prepare(
        'SELECT COALESCE(MAX(version_number), 0) AS max_ver FROM cv_versions WHERE cv_id = ? AND user_id = ?',
      )
      .get(cvId, userId) as DbRow | undefined;
    const nextVersionNumber = num(maxRow?.max_ver, 0) + 1;
    const id = crypto.randomUUID();
    const now = nowIso();

    db.prepare(
      `INSERT INTO cv_versions (
        id, cv_id, user_id, version_number, label,
        profile_snapshot_json, design_config_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      cvId,
      userId,
      nextVersionNumber,
      label.trim() || `Snapshot v${nextVersionNumber}`,
      JSON.stringify(cv.profileSnapshot),
      JSON.stringify(cv.designConfig),
      now,
    );

    const inserted = db
      .prepare('SELECT * FROM cv_versions WHERE id = ? AND user_id = ?')
      .get(id, userId) as DbRow | undefined;
    return inserted ? mapVersionRow(inserted) : null;
  });
}

export function listCvVersions(cvId: string, userId: string): CVVersion[] {
  const db = getDb();
  const rows = db
    .prepare(
      'SELECT * FROM cv_versions WHERE cv_id = ? AND user_id = ? ORDER BY version_number DESC',
    )
    .all(cvId, userId) as DbRow[];
  return rows.map(mapVersionRow);
}

export function restoreCvVersion(
  cvId: string,
  versionId: string,
  userId: string,
): CVDocument | null {
  return withTransaction(() => {
    const db = getDb();
    const row = db
      .prepare('SELECT * FROM cv_versions WHERE id = ? AND cv_id = ? AND user_id = ?')
      .get(versionId, cvId, userId) as DbRow | undefined;
    if (!row) return null;

    const version = mapVersionRow(row);
    // Capture a pre-restore safety snapshot before overwriting the active document
    createCvVersion(
      cvId,
      userId,
      `Pre-restore safety snapshot (before v${version.versionNumber})`,
    );

    return updateCv(cvId, userId, {
      templateId: version.designConfig.templateId,
      profileSnapshot: version.profileSnapshot,
      designConfig: version.designConfig,
    });
  });
}
