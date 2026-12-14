# AtelierCV Database Architecture

AtelierCV uses **Node.js `>=22.13.0` built-in `node:sqlite` (`DatabaseSync`)** for zero-dependency local persistence at `./data/atelier-cv.db` (configurable via `ATELIER_DB_PATH`).

- **Journal Mode:** `WAL` (Write-Ahead Logging) with `PRAGMA synchronous = NORMAL` and `PRAGMA temp_store = MEMORY`
- **Foreign Keys:** `PRAGMA foreign_keys = ON`
- **Busy Timeout:** `PRAGMA busy_timeout = 5000`
- **Versioned Migrations:** Ordered, transaction-wrapped `PRAGMA user_version` migrations (`v1` through `v9`) run automatically when the database singleton boots (`src/lib/db/client.ts`, `connection.ts`, `migrations-v1-v4.ts`, `migrations.ts`).
- **Atomic Transactions:** `withTransaction()` uses `BEGIN IMMEDIATE` for top-level transactions and SQLite `SAVEPOINT`s for nested calls.
- **Row-Level Isolation:** Every user-owned repository method requires `userId` and scopes queries with `WHERE ... AND user_id = ?` (and verifies ownership on child/linked records such as `cv_versions`, `cv_id`, `cover_letter_id`, and `job_analysis_id`).

---

## Tables Overview (13 Tables)

| Table | Purpose | Primary Key | Owner FK |
| :--- | :--- | :--- | :--- |
| `users` | Account identity, scrypt password hash, ephemeral demo flag | `id` (TEXT UUID) | — |
| `sessions` | Signed HTTP-only DB-backed auth sessions | `id` (TEXT UUID) | `user_id -> users(id)` |
| `career_profiles` | Multi-person Career Profiles (`label`, `is_active`) & completeness score | `id` (TEXT UUID) | `user_id -> users(id)` |
| `job_analyses` | Parsed JD requirements, company intel & design recommendation | `id` (TEXT UUID) | `user_id -> users(id)` |
| `cv_documents` | Tailored CV content, design config, ATS snapshot, `profile_id` link | `id` (TEXT UUID) | `user_id -> users(id)` |
| `cv_versions` | Immutable point-in-time CV snapshots | `id` (TEXT UUID) | `user_id -> users(id)` |
| `cover_letters` | Tailored cover letters linked to CVs / job analyses | `id` (TEXT UUID) | `user_id -> users(id)` |
| `applications` | Connected Kanban job application tracker & recruiter dossier | `id` (TEXT UUID) | `user_id -> users(id)` |
| `user_settings` | Theme, locale, paper defaults, AI provider, Local LLM & encrypted keys | `user_id` (TEXT UUID) | `user_id -> users(id)` |
| `custom_cv_templates` | User-saved AI-generated custom CV templates | `id` (TEXT UUID) | `user_id -> users(id)` |
| `custom_cover_letter_templates` | User-saved AI-generated custom cover letter templates | `id` (TEXT UUID) | `user_id -> users(id)` |
| `favorite_templates` | User-starred CV template IDs | `(user_id, template_id)` | `user_id -> users(id)` |
| `uploaded_assets` | Metadata for uploaded PDFs, DOCX, LinkedIn ZIPs & avatars | `id` (TEXT UUID) | `user_id -> users(id)` |

---

## SQLite Schema (`src/lib/db/schema-core.ts` & `schema-features.ts` — Effective v9 Schema)

```sql
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',
  is_ephemeral INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_ephemeral_created ON users(is_ephemeral, created_at);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS career_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1,
  profile_json TEXT NOT NULL,
  completeness_score INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_career_profiles_user_active ON career_profiles(user_id, is_active DESC, updated_at DESC);

CREATE TABLE IF NOT EXISTS job_analyses (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_title TEXT NOT NULL,
  company_name TEXT NOT NULL,
  source_url TEXT,
  raw_description TEXT NOT NULL,
  analysis_json TEXT NOT NULL,
  company_intel_json TEXT,
  design_recommendation_json TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_job_analyses_user_id ON job_analyses(user_id);
CREATE INDEX IF NOT EXISTS idx_job_analyses_user_updated ON job_analyses(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS cv_documents (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  profile_id TEXT REFERENCES career_profiles(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  target_role TEXT NOT NULL DEFAULT '',
  target_company TEXT NOT NULL DEFAULT '',
  template_id TEXT NOT NULL,
  profile_snapshot_json TEXT NOT NULL,
  design_config_json TEXT NOT NULL,
  ats_report_json TEXT,
  job_analysis_id TEXT REFERENCES job_analyses(id) ON DELETE SET NULL,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cv_documents_user_id ON cv_documents(user_id);
CREATE INDEX IF NOT EXISTS idx_cv_documents_profile_id ON cv_documents(user_id, profile_id);
CREATE INDEX IF NOT EXISTS idx_cv_documents_updated_at ON cv_documents(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_cv_documents_user_updated ON cv_documents(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS cv_versions (
  id TEXT PRIMARY KEY,
  cv_id TEXT NOT NULL REFERENCES cv_documents(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  label TEXT NOT NULL,
  profile_snapshot_json TEXT NOT NULL,
  design_config_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cv_versions_cv_id ON cv_versions(cv_id, user_id);
CREATE INDEX IF NOT EXISTS idx_cv_versions_cv_user_ver ON cv_versions(cv_id, user_id, version_number DESC);

CREATE TABLE IF NOT EXISTS cover_letters (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cv_id TEXT REFERENCES cv_documents(id) ON DELETE SET NULL,
  job_analysis_id TEXT REFERENCES job_analyses(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  recipient_name TEXT NOT NULL DEFAULT '',
  company_name TEXT NOT NULL DEFAULT '',
  role_title TEXT NOT NULL DEFAULT '',
  tone TEXT NOT NULL DEFAULT 'editorial',
  content_json TEXT NOT NULL,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cover_letters_user_id ON cover_letters(user_id);
CREATE INDEX IF NOT EXISTS idx_cover_letters_user_updated ON cover_letters(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS applications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cv_id TEXT REFERENCES cv_documents(id) ON DELETE SET NULL,
  cover_letter_id TEXT REFERENCES cover_letters(id) ON DELETE SET NULL,
  job_analysis_id TEXT REFERENCES job_analyses(id) ON DELETE SET NULL,
  company_name TEXT NOT NULL,
  role_title TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  job_url TEXT,
  status TEXT NOT NULL DEFAULT 'saved',
  applied_at TEXT,
  follow_up_at TEXT,
  salary_range TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  recruiter_name TEXT NOT NULL DEFAULT '',
  recruiter_email TEXT NOT NULL DEFAULT '',
  next_step TEXT NOT NULL DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'medium',
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_applications_user_id ON applications(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(user_id, status);
CREATE INDEX IF NOT EXISTS idx_applications_user_updated ON applications(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS user_settings (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  theme TEXT NOT NULL DEFAULT 'light',
  locale TEXT NOT NULL DEFAULT 'en',
  default_paper_size TEXT NOT NULL DEFAULT 'A4',
  ai_provider TEXT NOT NULL DEFAULT 'auto',
  ai_model TEXT NOT NULL DEFAULT '',
  ai_models_json TEXT NOT NULL DEFAULT '{}',
  ai_auto_fallback INTEGER NOT NULL DEFAULT 1,
  ai_apply_mode TEXT NOT NULL DEFAULT 'review',
  local_llm_preset TEXT NOT NULL DEFAULT 'ollama',
  local_llm_base_url TEXT NOT NULL DEFAULT 'http://localhost:11434',
  local_llm_model TEXT NOT NULL DEFAULT '',
  local_llm_fast_mode BOOLEAN NOT NULL DEFAULT false,
  encrypted_openai_key TEXT,
  encrypted_anthropic_key TEXT,
  encrypted_gemini_key TEXT,
  encrypted_local_llm_key TEXT,
  privacy_redact_pii INTEGER NOT NULL DEFAULT 1,
  pipeline_columns_json TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);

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

CREATE TABLE IF NOT EXISTS favorite_templates (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  template_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, template_id)
);

CREATE TABLE IF NOT EXISTS uploaded_assets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  sha256 TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_uploaded_assets_user_id ON uploaded_assets(user_id);
```

---

## Versioned Migrations (`PRAGMA user_version`)

`src/lib/db/connection.ts` runs ordered, `BEGIN IMMEDIATE` transaction-wrapped schema migrations (`migrations-v1-v4.ts` and `migrations.ts`) automatically on boot (`runVersionedMigrations`). Every `ALTER TABLE` migration inspects `PRAGMA table_info(...)` first so upgrading both fresh and legacy databases is idempotent:

- **v1 (`baseline_schema`):** Creates all core tables and indexes (`SCHEMA_SQL`).
- **v2 (`ephemeral_demo_users`):** Adds `users.is_ephemeral` and `idx_users_ephemeral_created`.
- **v3 (`user_settings_locale`):** Adds `user_settings.locale`.
- **v4 (`ai_apply_mode_and_custom_templates`):** Adds `user_settings.ai_apply_mode`, `custom_cv_templates`, and `custom_cover_letter_templates` (plus their `user_id, updated_at DESC` indexes).
- **v5 (`application_columns_and_dossier`):** Adds `user_settings.pipeline_columns_json` and `applications` dossier columns (`recruiter_name`, `recruiter_email`, `next_step`, `priority`).
- **v6 (`local_llm_and_provider_models`):** Adds 6 columns to `user_settings`:
  - `ai_models_json TEXT NOT NULL DEFAULT '{}'` — Per-provider saved model overrides (`openai`, `anthropic`, `gemini`, `local`).
  - `ai_auto_fallback INTEGER NOT NULL DEFAULT 1` — Whether `auto` / cloud provider execution may fall back to other connected providers or deterministic mode.
  - `local_llm_preset TEXT NOT NULL DEFAULT 'ollama'` — Active local server preset (`ollama`, `lmstudio`, `llamacpp`, `custom`).
  - `local_llm_base_url TEXT NOT NULL DEFAULT 'http://localhost:11434'` — Validated loopback/LAN/mDNS base URL for the local OpenAI-compatible server.
  - `local_llm_model TEXT NOT NULL DEFAULT ''` — Selected local model identifier.
  - `encrypted_local_llm_key TEXT` — Optional AES-256-GCM encrypted bearer key for protected local endpoints.
- **v7 (`multi_person_profiles`):** Enables multiple distinct person Career Profiles per account and links generated CVs to their source person profile:
  - Rebuilds `career_profiles` (when `is_active` is absent) inside the transaction via `career_profiles_v7` to drop the single-row `UNIQUE` constraint on `user_id`, add `label TEXT NOT NULL DEFAULT ''` (backfilled from `personalDetails.fullName`) and `is_active INTEGER NOT NULL DEFAULT 1`, and create `idx_career_profiles_user_active(user_id, is_active DESC, updated_at DESC)`.
  - Adds `cv_documents.profile_id TEXT REFERENCES career_profiles(id) ON DELETE SET NULL` and creates `idx_cv_documents_profile_id(user_id, profile_id)`.
- **v8 (`composite_perf_indexes`):** Adds 5 composite list/version indexes for faster per-user dashboard and editor queries (`idx_cv_documents_user_updated`, `idx_applications_user_updated`, `idx_cover_letters_user_updated`, `idx_job_analyses_user_updated`, and `idx_cv_versions_cv_user_ver`).
- **v9 (`local_llm_fast_mode`):** Adds `user_settings.local_llm_fast_mode INTEGER NOT NULL DEFAULT 0` to enable faster prompt/retry settings when running local LLMs such as Ollama.

---

## PostgreSQL-Compatible Equivalent Schema

To port AtelierCV to PostgreSQL for multi-instance deployments, map types as follows:

- `TEXT` primary keys -> `UUID PRIMARY KEY DEFAULT gen_random_uuid()` (or `TEXT` if preserving string IDs)
- `TEXT` JSON blobs -> `JSONB NOT NULL` (optionally add GIN indexes on `analysis_json` / `profile_json`)
- `TEXT` ISO timestamps -> `TIMESTAMPTZ NOT NULL DEFAULT now()`
- `INTEGER` booleans (`is_ephemeral`, `is_demo`, `privacy_redact_pii`, `ai_auto_fallback`, `local_llm_fast_mode`) -> `BOOLEAN NOT NULL DEFAULT false` / `true`
- `COLLATE NOCASE` on `users.email` -> `CITEXT NOT NULL UNIQUE` (`CREATE EXTENSION IF NOT EXISTS citext;`)

```sql
CREATE EXTENSION IF NOT EXISTS citext;

CREATE TABLE users (
  id UUID PRIMARY KEY,
  email CITEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',
  is_ephemeral BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_users_ephemeral_created ON users(is_ephemeral, created_at);

CREATE TABLE sessions (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);

CREATE TABLE career_profiles (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  profile_json JSONB NOT NULL,
  completeness_score INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_career_profiles_user_active ON career_profiles(user_id, is_active DESC, updated_at DESC);

CREATE TABLE job_analyses (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_title TEXT NOT NULL,
  company_name TEXT NOT NULL,
  source_url TEXT,
  raw_description TEXT NOT NULL,
  analysis_json JSONB NOT NULL,
  company_intel_json JSONB,
  design_recommendation_json JSONB,
  is_demo BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_job_analyses_user_id ON job_analyses(user_id);
CREATE INDEX idx_job_analyses_user_updated ON job_analyses(user_id, updated_at DESC);

CREATE TABLE cv_documents (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  profile_id UUID REFERENCES career_profiles(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  target_role TEXT NOT NULL DEFAULT '',
  target_company TEXT NOT NULL DEFAULT '',
  template_id TEXT NOT NULL,
  profile_snapshot_json JSONB NOT NULL,
  design_config_json JSONB NOT NULL,
  ats_report_json JSONB,
  job_analysis_id UUID REFERENCES job_analyses(id) ON DELETE SET NULL,
  is_demo BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_cv_documents_user_id ON cv_documents(user_id);
CREATE INDEX idx_cv_documents_profile_id ON cv_documents(user_id, profile_id);
CREATE INDEX idx_cv_documents_updated_at ON cv_documents(updated_at DESC);
CREATE INDEX idx_cv_documents_user_updated ON cv_documents(user_id, updated_at DESC);

CREATE TABLE cv_versions (
  id UUID PRIMARY KEY,
  cv_id UUID NOT NULL REFERENCES cv_documents(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  label TEXT NOT NULL,
  profile_snapshot_json JSONB NOT NULL,
  design_config_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_cv_versions_cv_id ON cv_versions(cv_id, user_id);
CREATE INDEX idx_cv_versions_cv_user_ver ON cv_versions(cv_id, user_id, version_number DESC);

CREATE TABLE cover_letters (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cv_id UUID REFERENCES cv_documents(id) ON DELETE SET NULL,
  job_analysis_id UUID REFERENCES job_analyses(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  recipient_name TEXT NOT NULL DEFAULT '',
  company_name TEXT NOT NULL DEFAULT '',
  role_title TEXT NOT NULL DEFAULT '',
  tone TEXT NOT NULL DEFAULT 'editorial',
  content_json JSONB NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_cover_letters_user_id ON cover_letters(user_id);
CREATE INDEX idx_cover_letters_user_updated ON cover_letters(user_id, updated_at DESC);

CREATE TABLE applications (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cv_id UUID REFERENCES cv_documents(id) ON DELETE SET NULL,
  cover_letter_id UUID REFERENCES cover_letters(id) ON DELETE SET NULL,
  job_analysis_id UUID REFERENCES job_analyses(id) ON DELETE SET NULL,
  company_name TEXT NOT NULL,
  role_title TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  job_url TEXT,
  status TEXT NOT NULL DEFAULT 'saved',
  applied_at TIMESTAMPTZ,
  follow_up_at TIMESTAMPTZ,
  salary_range TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  recruiter_name TEXT NOT NULL DEFAULT '',
  recruiter_email TEXT NOT NULL DEFAULT '',
  next_step TEXT NOT NULL DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'medium',
  is_demo BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_applications_user_id ON applications(user_id);
CREATE INDEX idx_applications_status ON applications(user_id, status);
CREATE INDEX idx_applications_user_updated ON applications(user_id, updated_at DESC);

CREATE TABLE user_settings (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  theme TEXT NOT NULL DEFAULT 'light',
  locale TEXT NOT NULL DEFAULT 'en',
  default_paper_size TEXT NOT NULL DEFAULT 'A4',
  ai_provider TEXT NOT NULL DEFAULT 'auto',
  ai_model TEXT NOT NULL DEFAULT '',
  ai_models_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ai_auto_fallback BOOLEAN NOT NULL DEFAULT true,
  ai_apply_mode TEXT NOT NULL DEFAULT 'review',
  local_llm_preset TEXT NOT NULL DEFAULT 'ollama',
  local_llm_base_url TEXT NOT NULL DEFAULT 'http://localhost:11434',
  local_llm_model TEXT NOT NULL DEFAULT '',
  local_llm_fast_mode BOOLEAN NOT NULL DEFAULT false,
  encrypted_openai_key TEXT,
  encrypted_anthropic_key TEXT,
  encrypted_gemini_key TEXT,
  encrypted_local_llm_key TEXT,
  privacy_redact_pii BOOLEAN NOT NULL DEFAULT true,
  pipeline_columns_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE custom_cv_templates (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'editorial',
  base_template_id TEXT NOT NULL DEFAULT 'editorial-classic',
  design_config_json JSONB NOT NULL,
  sample_prompt TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_custom_cv_templates_user_updated ON custom_cv_templates(user_id, updated_at DESC);

CREATE TABLE custom_cover_letter_templates (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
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
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_custom_cover_letter_templates_user_updated ON custom_cover_letter_templates(user_id, updated_at DESC);

CREATE TABLE favorite_templates (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  template_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, template_id)
);

CREATE TABLE uploaded_assets (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL,
  sha256 TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_uploaded_assets_user_id ON uploaded_assets(user_id);
```
