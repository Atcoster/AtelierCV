import type { DatabaseSync } from 'node:sqlite';
import { CORE_SCHEMA_SQL } from './schema-core';
import { FEATURES_SCHEMA_SQL } from './schema-features';

export interface DbMigration {
  version: number;
  name: string;
  run: (db: DatabaseSync) => void;
}

const SCHEMA_SQL = `${CORE_SCHEMA_SQL}\n${FEATURES_SCHEMA_SQL}`;

export const MIGRATIONS_V1_TO_V4: DbMigration[] = [
  {
    version: 1,
    name: 'baseline_schema',
    run: (db) => {
      db.exec(SCHEMA_SQL);
    },
  },
  {
    version: 2,
    name: 'ephemeral_demo_users',
    run: (db) => {
      const cols = db.prepare('PRAGMA table_info(users)').all() as Array<{ name?: string }>;
      const hasEphemeral = cols.some((c) => c.name === 'is_ephemeral');
      if (!hasEphemeral) {
        db.exec('ALTER TABLE users ADD COLUMN is_ephemeral INTEGER NOT NULL DEFAULT 0;');
      }
      db.exec(
        'CREATE INDEX IF NOT EXISTS idx_users_ephemeral_created ON users(is_ephemeral, created_at);',
      );
    },
  },
  {
    version: 3,
    name: 'user_settings_locale',
    run: (db) => {
      const cols = db
        .prepare('PRAGMA table_info(user_settings)')
        .all() as Array<{ name?: string }>;
      const hasLocale = cols.some((c) => c.name === 'locale');
      if (!hasLocale) {
        db.exec("ALTER TABLE user_settings ADD COLUMN locale TEXT NOT NULL DEFAULT 'en';");
      }
    },
  },
  {
    version: 4,
    name: 'ai_apply_mode_and_custom_templates',
    run: (db) => {
      const cols = db
        .prepare('PRAGMA table_info(user_settings)')
        .all() as Array<{ name?: string }>;
      const hasAiApplyMode = cols.some((c) => c.name === 'ai_apply_mode');
      if (!hasAiApplyMode) {
        db.exec("ALTER TABLE user_settings ADD COLUMN ai_apply_mode TEXT NOT NULL DEFAULT 'review';");
      }

      db.exec(`
        CREATE TABLE IF NOT EXISTS custom_cv_templates (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          name TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          category TEXT NOT NULL DEFAULT 'editorial',
          base_template_id TEXT NOT NULL DEFAULT 'editorial-classic',
          design_config_json TEXT NOT NULL,
          sample_prompt TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_custom_cv_templates_user_updated ON custom_cv_templates(user_id, updated_at DESC);

        CREATE TABLE IF NOT EXISTS custom_cover_letter_templates (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          name TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          tone TEXT NOT NULL DEFAULT 'editorial',
          layout_style TEXT NOT NULL DEFAULT 'editorial',
          accent_color TEXT NOT NULL DEFAULT '#1B4332',
          font_pairing TEXT NOT NULL DEFAULT 'Newsreader + Plus Jakarta Sans',
          opening_guidance TEXT NOT NULL DEFAULT '',
          body_guidance TEXT NOT NULL DEFAULT '',
          closing_guidance TEXT NOT NULL DEFAULT '',
          sample_prompt TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_custom_cover_letter_templates_user_updated ON custom_cover_letter_templates(user_id, updated_at DESC);
      `);
    },
  },
];
