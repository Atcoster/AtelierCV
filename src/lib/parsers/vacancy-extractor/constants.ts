export const ACRONYM_MAP: Record<string, string> = {
  ai: 'AI',
  ml: 'ML',
  ui: 'UI',
  ux: 'UX',
  qa: 'QA',
  sre: 'SRE',
  api: 'API',
  ios: 'iOS',
  php: 'PHP',
  sql: 'SQL',
  devops: 'DevOps',
  devsecops: 'DevSecOps',
  cto: 'CTO',
  ceo: 'CEO',
  cfo: 'CFO',
  vp: 'VP',
  hr: 'HR',
  it: 'IT',
  b2b: 'B2B',
  b2c: 'B2C',
  saas: 'SaaS',
  aws: 'AWS',
  gcp: 'GCP',
  nlp: 'NLP',
  llm: 'LLM',
  sdk: 'SDK',
  erp: 'ERP',
  crm: 'CRM',
  seo: 'SEO',
  sem: 'SEM',
  pm: 'PM',
  fpga: 'FPGA',
  bi: 'BI',
};

export const LOWERCASE_WORDS = new Set([
  'and', 'or', 'of', 'in', 'for', 'to', 'at', 'the', 'a', 'an', 'with', 'on',
  'de', 'del', 'la', 'el', 'en', 'y', 'para', 'van', 'der', 'und', 'et',
]);

export const GENERIC_JOB_BOARDS = new Set([
  'linkedin', 'indeed', 'glassdoor', 'monster', 'ziprecruiter', 'wellfound',
  'angel', 'stepstone', 'xing', 'infojobs', 'tecnoempleo', 'greenhouse',
  'lever', 'ashbyhq', 'workable', 'myworkdayjobs', 'bamboohr', 'recruitee',
  'personio', 'breezy', 'smartrecruiters', 'icims', 'taleo', 'jobvite',
  'jazzhr', 'rippling', 'dover', 'welcome', 'welcometothejungle', 'otta',
  'dice', 'simplyhired', 'reed', 'totaljobs', 'seek', 'naukri', 'join',
  'teamtailor', 'workday', 'job', 'jobs', 'careers',
]);

export const SKIP_PATH_SEGMENTS = new Set([
  'jobs', 'job', 'careers', 'career', 'openings', 'opening', 'positions',
  'position', 'listing', 'listings', 'view', 'apply', 'application', 'detail',
  'details', 'posting', 'postings', 'vacancy', 'vacancies', 'opportunities',
  'opportunity', 'roles', 'role', 'search', 'results', 'en', 'es', 'de', 'fr',
  'nl', 'us', 'uk', 'eu', 'en-us', 'en-gb', 'es-es', 'de-de', 'fr-fr', 'nl-nl',
  'j', 'o', 'p', 's', 'in', 'c', 'd', 'external', 'public', 'boards', 'board',
  'embed', 'company', 'companies',
]);

export const BOILERPLATE_TITLE_SUFFIXES = [
  'careers', 'jobs', 'job', 'job opening', 'job board', 'linkedin', 'indeed',
  'glassdoor', 'greenhouse', 'lever', 'ashby', 'workday', 'smartrecruiters',
  'workable', 'wellfound', 'apply now', 'join us', 'hiring',
];
