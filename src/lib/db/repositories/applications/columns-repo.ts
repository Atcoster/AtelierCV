import {
  ApplicationPipelineColumnSchema,
  type ApplicationPipelineColumn,
} from '@/types';
import { getDb, withTransaction } from '../../client';
import { type DbRow, nowIso, str } from '../helpers';
import { settingsRepo } from '../settings';
import { cloneDefaultColumns, normalizePipelineColumns } from './mappers';

export const applicationColumnsRepo = {
  getForUser(userId: string): ApplicationPipelineColumn[] {
    const db = getDb();
    const row = db
      .prepare('SELECT pipeline_columns_json FROM user_settings WHERE user_id = ?')
      .get(userId) as DbRow | undefined;

    const raw = str(row?.pipeline_columns_json).trim();
    if (!raw) {
      return cloneDefaultColumns();
    }

    try {
      const parsedJson = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsedJson)) {
        return cloneDefaultColumns();
      }
      const normalized = normalizePipelineColumns(parsedJson);
      return normalized.length > 0 ? normalized : cloneDefaultColumns();
    } catch {
      return cloneDefaultColumns();
    }
  },

  saveForUser(userId: string, columns: ApplicationPipelineColumn[]): ApplicationPipelineColumn[] {
    if (!Array.isArray(columns) || columns.length === 0) {
      throw new Error('At least one pipeline column is required.');
    }

    const seen = new Set<string>();
    const deduped: ApplicationPipelineColumn[] = [];
    for (const rawCol of columns) {
      const parsed = ApplicationPipelineColumnSchema.parse(rawCol);
      if (seen.has(parsed.id)) continue;
      seen.add(parsed.id);
      deduped.push(parsed);
    }

    if (deduped.length === 0) {
      throw new Error('At least one valid pipeline column is required.');
    }
    if (deduped.length > 12) {
      throw new Error('A maximum of 12 pipeline columns is allowed.');
    }

    const normalized = deduped.map((col, idx) => ({
      ...col,
      order: idx,
    }));

    return withTransaction(() => {
      settingsRepo.getOrCreate(userId);
      const db = getDb();
      const now = nowIso();
      const serialized = JSON.stringify(normalized);
      db.prepare(
        'UPDATE user_settings SET pipeline_columns_json = ?, updated_at = ? WHERE user_id = ?',
      ).run(serialized, now, userId);
      return normalized;
    });
  },
};
