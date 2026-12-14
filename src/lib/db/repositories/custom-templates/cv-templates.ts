import crypto from 'node:crypto';
import {
  CVDesignConfigSchema,
  TemplateCategorySchema,
  type CustomCVTemplate,
} from '@/types';
import { getDb, withTransaction } from '../../client';
import { type DbRow, nowIso } from '../helpers';
import {
  assertCustomTemplateLimit,
  mapCustomCvTemplateRow,
  MAX_CUSTOM_TEMPLATES_PER_USER,
  type CreateCustomCVTemplateInput,
} from './mappers';

function listByUser(userId: string): CustomCVTemplate[] {
  const db = getDb();
  const rows = db
    .prepare(
      'SELECT * FROM custom_cv_templates WHERE user_id = ? ORDER BY updated_at DESC LIMIT ?',
    )
    .all(userId, MAX_CUSTOM_TEMPLATES_PER_USER) as DbRow[];
  return rows.map(mapCustomCvTemplateRow);
}

function getByIdForUser(userId: string, id: string): CustomCVTemplate | null {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM custom_cv_templates WHERE id = ? AND user_id = ?')
    .get(id, userId) as DbRow | undefined;
  return row ? mapCustomCvTemplateRow(row) : null;
}

function create(userId: string, input: CreateCustomCVTemplateInput): CustomCVTemplate {
  return withTransaction(() => {
    const db = getDb();
    assertCustomTemplateLimit(db, 'cv', userId);

    const id = input.id?.trim() || `custom-cv-${crypto.randomUUID().slice(0, 12)}`;
    const now = nowIso();
    const name = input.name.trim().slice(0, 120);
    if (!name) {
      throw new Error('Custom CV template name is required.');
    }

    const description = (input.description ?? '').trim().slice(0, 500);
    const category = input.category
      ? TemplateCategorySchema.parse(input.category)
      : 'editorial';
    const baseTemplateId = (input.baseTemplateId ?? 'editorial-classic').trim().slice(0, 120);
    const samplePrompt = (input.samplePrompt ?? '').trim().slice(0, 400);
    const designConfig = CVDesignConfigSchema.parse({
      ...input.designConfig,
      templateId: id,
    });

    db.prepare(
      `INSERT INTO custom_cv_templates (
        id, user_id, name, description, category, base_template_id,
        design_config_json, sample_prompt, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      userId,
      name,
      description,
      category,
      baseTemplateId,
      JSON.stringify(designConfig),
      samplePrompt,
      now,
      now,
    );

    return getByIdForUser(userId, id)!;
  });
}

function deleteForUser(userId: string, id: string): boolean {
  const db = getDb();
  const res = db
    .prepare('DELETE FROM custom_cv_templates WHERE id = ? AND user_id = ?')
    .run(id, userId);
  return Number(res.changes) > 0;
}

export const customCvTemplatesRepo = {
  listByUser,
  getByIdForUser,
  create,
  deleteForUser,
};
