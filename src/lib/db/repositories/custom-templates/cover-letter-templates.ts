import crypto from 'node:crypto';
import {
  CoverLetterToneSchema,
  CustomCoverLetterLayoutStyleSchema,
  type CustomCoverLetterTemplate,
} from '@/types';
import { getDb, withTransaction } from '../../client';
import { type DbRow, nowIso } from '../helpers';
import {
  assertCustomTemplateLimit,
  mapCustomCoverLetterTemplateRow,
  MAX_CUSTOM_TEMPLATES_PER_USER,
  type CreateCustomCoverLetterTemplateInput,
} from './mappers';

function listByUser(userId: string): CustomCoverLetterTemplate[] {
  const db = getDb();
  const rows = db
    .prepare(
      'SELECT * FROM custom_cover_letter_templates WHERE user_id = ? ORDER BY updated_at DESC LIMIT ?',
    )
    .all(userId, MAX_CUSTOM_TEMPLATES_PER_USER) as DbRow[];
  return rows.map(mapCustomCoverLetterTemplateRow);
}

function getByIdForUser(userId: string, id: string): CustomCoverLetterTemplate | null {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM custom_cover_letter_templates WHERE id = ? AND user_id = ?')
    .get(id, userId) as DbRow | undefined;
  return row ? mapCustomCoverLetterTemplateRow(row) : null;
}

function create(
  userId: string,
  input: CreateCustomCoverLetterTemplateInput,
): CustomCoverLetterTemplate {
  return withTransaction(() => {
    const db = getDb();
    assertCustomTemplateLimit(db, 'coverLetter', userId);

    const id = input.id?.trim() || `custom-cl-${crypto.randomUUID().slice(0, 12)}`;
    const now = nowIso();
    const name = input.name.trim().slice(0, 120);
    if (!name) {
      throw new Error('Custom cover letter template name is required.');
    }

    const description = (input.description ?? '').trim().slice(0, 500);
    const tone = input.tone ? CoverLetterToneSchema.parse(input.tone) : 'editorial';
    const layoutStyle = input.layoutStyle
      ? CustomCoverLetterLayoutStyleSchema.parse(input.layoutStyle)
      : 'editorial';
    const accentColor = (input.accentColor ?? '#1B4332').trim().slice(0, 32) || '#1B4332';
    const fontPairing =
      (input.fontPairing ?? 'Newsreader + Plus Jakarta Sans').trim().slice(0, 64) ||
      'Newsreader + Plus Jakarta Sans';
    const openingGuidance = (input.openingGuidance ?? '').trim().slice(0, 600);
    const bodyGuidance = (input.bodyGuidance ?? '').trim().slice(0, 800);
    const closingGuidance = (input.closingGuidance ?? '').trim().slice(0, 600);
    const samplePrompt = (input.samplePrompt ?? '').trim().slice(0, 400);

    db.prepare(
      `INSERT INTO custom_cover_letter_templates (
        id, user_id, name, description, tone, layout_style, accent_color,
        font_pairing, opening_guidance, body_guidance, closing_guidance,
        sample_prompt, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      userId,
      name,
      description,
      tone,
      layoutStyle,
      accentColor,
      fontPairing,
      openingGuidance,
      bodyGuidance,
      closingGuidance,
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
    .prepare('DELETE FROM custom_cover_letter_templates WHERE id = ? AND user_id = ?')
    .run(id, userId);
  return Number(res.changes) > 0;
}

export const customCoverLetterTemplatesRepo = {
  listByUser,
  getByIdForUser,
  create,
  deleteForUser,
};
