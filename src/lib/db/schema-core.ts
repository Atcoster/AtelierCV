export const CORE_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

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
`;
