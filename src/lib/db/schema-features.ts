export const FEATURES_SCHEMA_SQL = `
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
  local_llm_fast_mode INTEGER NOT NULL DEFAULT 0,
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
`;
