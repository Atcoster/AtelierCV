import type { DatabaseSync } from 'node:sqlite';
import { MIGRATIONS_V1_TO_V4, type DbMigration } from './migrations-v1-v4';

function hasTable(db: DatabaseSync, tableName: string): boolean {
  const row = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
    .get(tableName) as { name?: string } | undefined;
  return Boolean(row?.name);
}

const MIGRATIONS_V5_TO_V8: DbMigration[] = [
  {
    version: 5,
    name: 'application_columns_and_dossier',
    run: (db) => {
      const settingsCols = db
        .prepare('PRAGMA table_info(user_settings)')
        .all() as Array<{ name?: string }>;
      if (!settingsCols.some((c) => c.name === 'pipeline_columns_json')) {
        db.exec(
          "ALTER TABLE user_settings ADD COLUMN pipeline_columns_json TEXT NOT NULL DEFAULT '';",
        );
      }

      const appCols = db
        .prepare('PRAGMA table_info(applications)')
        .all() as Array<{ name?: string }>;
      const appColNames = new Set(appCols.map((c) => c.name));

      if (!appColNames.has('recruiter_name')) {
        db.exec("ALTER TABLE applications ADD COLUMN recruiter_name TEXT NOT NULL DEFAULT '';");
      }
      if (!appColNames.has('recruiter_email')) {
        db.exec("ALTER TABLE applications ADD COLUMN recruiter_email TEXT NOT NULL DEFAULT '';");
      }
      if (!appColNames.has('next_step')) {
        db.exec("ALTER TABLE applications ADD COLUMN next_step TEXT NOT NULL DEFAULT '';");
      }
      if (!appColNames.has('priority')) {
        db.exec("ALTER TABLE applications ADD COLUMN priority TEXT NOT NULL DEFAULT 'medium';");
      }
    },
  },
  {
    version: 6,
    name: 'local_llm_and_provider_models',
    run: (db) => {
      const cols = db
        .prepare('PRAGMA table_info(user_settings)')
        .all() as Array<{ name?: string }>;
      const existing = new Set(cols.map((c) => c.name));
      const additions: Array<[string, string]> = [
        ['ai_models_json', "TEXT NOT NULL DEFAULT '{}'"],
        ['ai_auto_fallback', 'INTEGER NOT NULL DEFAULT 1'],
        ['local_llm_preset', "TEXT NOT NULL DEFAULT 'ollama'"],
        ['local_llm_base_url', "TEXT NOT NULL DEFAULT 'http://localhost:11434'"],
        ['local_llm_model', "TEXT NOT NULL DEFAULT ''"],
        ['encrypted_local_llm_key', 'TEXT'],
      ];
      for (const [col, def] of additions) {
        if (!existing.has(col)) {
          db.exec(`ALTER TABLE user_settings ADD COLUMN ${col} ${def};`);
        }
      }
    },
  },
  {
    version: 7,
    name: 'multi_person_profiles',
    run: (db) => {
      const profileCols = db
        .prepare('PRAGMA table_info(career_profiles)')
        .all() as Array<{ name?: string }>;
      const hasIsActive = profileCols.some((c) => c.name === 'is_active');
      if (!hasIsActive) {
        db.exec(`
          CREATE TABLE career_profiles_v7 (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            label TEXT NOT NULL DEFAULT '',
            is_active INTEGER NOT NULL DEFAULT 1,
            profile_json TEXT NOT NULL,
            completeness_score INTEGER NOT NULL DEFAULT 0,
            updated_at TEXT NOT NULL,
            created_at TEXT NOT NULL
          );
          INSERT INTO career_profiles_v7 (
            id, user_id, label, is_active, profile_json, completeness_score, updated_at, created_at
          )
          SELECT
            id,
            user_id,
            COALESCE(NULLIF(TRIM(json_extract(profile_json, '$.personalDetails.fullName')), ''), ''),
            1,
            profile_json,
            completeness_score,
            updated_at,
            created_at
          FROM career_profiles;
          DROP TABLE career_profiles;
          ALTER TABLE career_profiles_v7 RENAME TO career_profiles;
        `);
      }
      db.exec(
        'CREATE INDEX IF NOT EXISTS idx_career_profiles_user_active ON career_profiles(user_id, is_active DESC, updated_at DESC);',
      );

      const cvCols = db
        .prepare('PRAGMA table_info(cv_documents)')
        .all() as Array<{ name?: string }>;
      if (!cvCols.some((c) => c.name === 'profile_id')) {
        db.exec(
          'ALTER TABLE cv_documents ADD COLUMN profile_id TEXT REFERENCES career_profiles(id) ON DELETE SET NULL;',
        );
      }
      db.exec(
        'CREATE INDEX IF NOT EXISTS idx_cv_documents_profile_id ON cv_documents(user_id, profile_id);',
      );
    },
  },
  {
    version: 8,
    name: 'composite_perf_indexes',
    run: (db) => {
      const candidates: Array<[string, string]> = [
        [
          'cv_documents',
          'CREATE INDEX IF NOT EXISTS idx_cv_documents_user_updated ON cv_documents(user_id, updated_at DESC);',
        ],
        [
          'applications',
          'CREATE INDEX IF NOT EXISTS idx_applications_user_updated ON applications(user_id, updated_at DESC);',
        ],
        [
          'cover_letters',
          'CREATE INDEX IF NOT EXISTS idx_cover_letters_user_updated ON cover_letters(user_id, updated_at DESC);',
        ],
        [
          'job_analyses',
          'CREATE INDEX IF NOT EXISTS idx_job_analyses_user_updated ON job_analyses(user_id, updated_at DESC);',
        ],
        [
          'cv_versions',
          'CREATE INDEX IF NOT EXISTS idx_cv_versions_cv_user_ver ON cv_versions(cv_id, user_id, version_number DESC);',
        ],
      ];
      for (const [table, sql] of candidates) {
        if (hasTable(db, table)) {
          db.exec(sql);
        }
      }
    },
  },
  {
    version: 9,
    name: 'local_llm_fast_mode',
    run: (db) => {
      if (!hasTable(db, 'user_settings')) return;
      const cols = db.prepare('PRAGMA table_info(user_settings)').all() as Array<{ name?: string }>;
      if (!cols.some((c) => c.name === 'local_llm_fast_mode')) {
        db.exec('ALTER TABLE user_settings ADD COLUMN local_llm_fast_mode INTEGER NOT NULL DEFAULT 0;');
      }
    },
  },
];

const MIGRATIONS: DbMigration[] = [...MIGRATIONS_V1_TO_V4, ...MIGRATIONS_V5_TO_V8];

export function runVersionedMigrations(db: DatabaseSync): void {
  const row = db.prepare('PRAGMA user_version').get() as { user_version?: number } | undefined;
  let currentVersion = Number(row?.user_version ?? 0);

  for (const migration of MIGRATIONS) {
    if (currentVersion < migration.version) {
      db.exec('BEGIN IMMEDIATE;');
      try {
        migration.run(db);
        db.exec(`PRAGMA user_version = ${migration.version};`);
        db.exec('COMMIT;');
        currentVersion = migration.version;
      } catch (err) {
        db.exec('ROLLBACK;');
        throw err;
      }
    }
  }
}
