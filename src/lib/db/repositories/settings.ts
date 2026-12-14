import type { SQLOutputValue } from 'node:sqlite';
import {
  AIApplyModeSchema,
  AIProviderSchema,
  LocalLlmPresetSchema,
  PaperFormatSchema,
  ThemePreferenceSchema,
  UserSettingsSchema,
  type UserSettings,
} from '@/types';
import { AppLocaleSchema } from '@/lib/i18n/locales';
import { decryptSecret, encryptSecret } from '@/lib/security';
import { getDb, withTransaction } from '../client';
import { type DbRow, nowIso, optStr, str } from './helpers';
import {
  DEFAULT_LOCAL_LLM_URL,
  mapSettingsRow,
  resolveModelFields,
  type UserSettingsUpdatePatch,
} from './settings-mapper';

export type { UserSettingsUpdatePatch } from './settings-mapper';

const KEY_COLUMNS = {
  openai: 'encrypted_openai_key',
  anthropic: 'encrypted_anthropic_key',
  gemini: 'encrypted_gemini_key',
  local: 'encrypted_local_llm_key',
} as const;

function resolveKey(existingVal: SQLOutputValue | undefined, incoming: string | null | undefined): string | null {
  if (incoming === undefined) return optStr(existingVal);
  const trimmed = incoming?.trim() ?? '';
  return trimmed ? encryptSecret(trimmed) : null;
}

export const settingsRepo = {
  getOrCreate(userId: string): UserSettings {
    return withTransaction(() => {
      const db = getDb();
      const row = db.prepare('SELECT * FROM user_settings WHERE user_id = ?').get(userId) as DbRow | undefined;
      if (row) return mapSettingsRow(row);

      const now = nowIso();
      db.prepare(
        `INSERT INTO user_settings (
          user_id, theme, locale, default_paper_size, ai_provider, ai_model, ai_models_json,
          ai_auto_fallback, ai_apply_mode, local_llm_preset, local_llm_base_url, local_llm_model,
          local_llm_fast_mode, encrypted_openai_key, encrypted_anthropic_key, encrypted_gemini_key,
          encrypted_local_llm_key, privacy_redact_pii, updated_at
        ) VALUES (?, 'light', 'en', 'A4', 'auto', '', '{}', 1, 'review', 'ollama', ?, '', 0, NULL, NULL, NULL, NULL, 1, ?)`,
      ).run(userId, DEFAULT_LOCAL_LLM_URL, now);

      return UserSettingsSchema.parse({ userId, updatedAt: now });
    });
  },

  update(userId: string, patch: UserSettingsUpdatePatch): UserSettings {
    return withTransaction(() => {
      this.getOrCreate(userId);
      const db = getDb();
      const row = db.prepare('SELECT * FROM user_settings WHERE user_id = ?').get(userId) as DbRow;
      const existing = mapSettingsRow(row);
      const nextProvider = patch.aiProvider ? AIProviderSchema.parse(patch.aiProvider) : existing.aiProvider;
      const models = resolveModelFields(existing, patch, nextProvider);

      db.prepare(
        `UPDATE user_settings
         SET theme = ?, locale = ?, default_paper_size = ?, ai_provider = ?, ai_model = ?,
             ai_models_json = ?, ai_auto_fallback = ?, ai_apply_mode = ?,
             local_llm_preset = ?, local_llm_base_url = ?, local_llm_model = ?,
             local_llm_fast_mode = ?, encrypted_openai_key = ?, encrypted_anthropic_key = ?,
             encrypted_gemini_key = ?, encrypted_local_llm_key = ?, privacy_redact_pii = ?,
             updated_at = ?
         WHERE user_id = ?`,
      ).run(
        patch.theme ? ThemePreferenceSchema.parse(patch.theme) : existing.theme,
        patch.locale ? AppLocaleSchema.parse(patch.locale) : existing.locale,
        patch.defaultPaperSize ? PaperFormatSchema.parse(patch.defaultPaperSize) : existing.defaultPaperSize,
        nextProvider,
        models.aiModel,
        JSON.stringify(models.aiModels),
        (patch.aiAutoFallback !== undefined ? patch.aiAutoFallback : existing.aiAutoFallback) ? 1 : 0,
        patch.aiApplyMode ? AIApplyModeSchema.parse(patch.aiApplyMode) : existing.aiApplyMode,
        patch.localLlmPreset ? LocalLlmPresetSchema.parse(patch.localLlmPreset) : existing.localLlmPreset,
        patch.localLlmBaseUrl !== undefined
          ? patch.localLlmBaseUrl.trim() || DEFAULT_LOCAL_LLM_URL
          : existing.localLlmBaseUrl,
        models.localLlmModel,
        (patch.localLlmFastMode !== undefined ? patch.localLlmFastMode : existing.localLlmFastMode) ? 1 : 0,
        resolveKey(row.encrypted_openai_key, patch.openAiKey),
        resolveKey(row.encrypted_anthropic_key, patch.anthropicKey),
        resolveKey(row.encrypted_gemini_key, patch.geminiKey),
        resolveKey(row.encrypted_local_llm_key, patch.localLlmKey),
        (patch.privacyRedactPii !== undefined ? patch.privacyRedactPii : existing.privacyRedactPii) ? 1 : 0,
        nowIso(),
        userId,
      );

      return this.getOrCreate(userId);
    });
  },

  getDecryptedApiKey(userId: string, provider: 'openai' | 'anthropic' | 'gemini' | 'local'): string | null {
    const row = getDb()
      .prepare(
        `SELECT encrypted_openai_key, encrypted_anthropic_key, encrypted_gemini_key,
                encrypted_local_llm_key FROM user_settings WHERE user_id = ?`,
      )
      .get(userId) as DbRow | undefined;
    if (!row) return null;

    const encrypted = optStr(row[KEY_COLUMNS[provider]]);
    if (!encrypted) return null;

    try {
      return decryptSecret(encrypted);
    } catch {
      return null;
    }
  },
};

export const favoriteTemplatesRepo = {
  listByUser(userId: string): string[] {
    const rows = getDb()
      .prepare('SELECT template_id FROM favorite_templates WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId) as DbRow[];
    return rows.map((row) => str(row.template_id));
  },

  toggle(userId: string, templateId: string): { templateId: string; isFavorite: boolean } {
    return withTransaction(() => {
      const db = getDb();
      const existing = db
        .prepare('SELECT template_id FROM favorite_templates WHERE user_id = ? AND template_id = ?')
        .get(userId, templateId) as DbRow | undefined;
      if (existing) {
        db.prepare('DELETE FROM favorite_templates WHERE user_id = ? AND template_id = ?').run(userId, templateId);
        return { templateId, isFavorite: false };
      }
      db.prepare('INSERT INTO favorite_templates (user_id, template_id, created_at) VALUES (?, ?, ?)').run(
        userId,
        templateId,
        nowIso(),
      );
      return { templateId, isFavorite: true };
    });
  },
};
