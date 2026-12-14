export const KNOWN_TECHNICAL_SKILLS = [
  'TypeScript', 'JavaScript', 'React', 'React 19', 'Next.js', 'Vue', 'Angular', 'Node.js',
  'Python', 'Go', 'Rust', 'Java', 'C++', 'C#', '.NET', 'SQL', 'PostgreSQL', 'MySQL', 'SQLite',
  'MongoDB', 'Redis', 'GraphQL', 'REST API', 'Docker', 'Kubernetes', 'Terraform', 'AWS',
  'GCP', 'Azure', 'CI/CD', 'GitHub Actions', 'Playwright', 'Vitest', 'Jest', 'Cypress',
  'Tailwind CSS', 'CSS', 'HTML', 'Figma', 'Design Systems', 'WCAG', 'Accessibility',
  'Machine Learning', 'LLM', 'PyTorch', 'TensorFlow', 'Data Modeling', 'Spark', 'Kafka',
  'Linux', 'Observability', 'OpenTelemetry', 'Microservices', 'Security', 'OAuth', 'SSO',
  'Financial Modeling', 'Excel', 'Tableau', 'Power BI', 'Salesforce', 'SAP', 'Jira',
];

export const KNOWN_SOFT_SKILLS = [
  'Leadership', 'Cross-functional collaboration', 'Stakeholder management', 'Mentorship',
  'Communication', 'Technical writing', 'Strategic thinking', 'Problem solving',
  'Ownership', 'Project management', 'Agile', 'Scrum', 'Decision-making',
];

export const KNOWN_LANGUAGES = [
  'English', 'German', 'French', 'Spanish', 'Italian', 'Dutch', 'Portuguese',
  'Mandarin', 'Japanese', 'Swedish', 'Norwegian', 'Danish', 'Polish',
];

export const CERTIFICATION_PATTERNS = [
  /\b(AWS Certified[^.,;\n]*)/gi,
  /\b(Google Cloud[^.,;\n]*Certified[^.,;\n]*)/gi,
  /\b(Azure[^.,;\n]*Certified[^.,;\n]*)/gi,
  /\b(PMP|PRINCE2|CISSP|CISM|CISA|CKA|CKAD|CPACC|CFA|CPA|ITIL|Scrum Master|CSM)\b/g,
];

export const INDUSTRY_HINTS: Array<{ industry: string; regex: RegExp }> = [
  { industry: 'Fintech & Financial Services', regex: /\b(fintech|banking|treasury|payments|trading|compliance|ledger|audit|wealth)\b/i },
  { industry: 'Digital Publishing & Media SaaS', regex: /\b(publishing|editorial|authoring|cms|print|typography|journalism|media)\b/i },
  { industry: 'Healthcare & Biotech', regex: /\b(healthcare|clinical|medical|biotech|pharma|hipaa|patient|genomics)\b/i },
  { industry: 'Enterprise SaaS & Cloud', regex: /\b(saas|b2b|cloud platform|enterprise software|developer tools|api platform|infrastructure)\b/i },
  { industry: 'AI & Data Platforms', regex: /\b(artificial intelligence|machine learning|llm|mlops|data platform|analytics)\b/i },
  { industry: 'E-Commerce & Retail', regex: /\b(ecommerce|e-commerce|retail|checkout|marketplace|supply chain|merchandising)\b/i },
  { industry: 'Consulting & Advisory', regex: /\b(consulting|advisory|client engagements|management consulting|transformation)\b/i },
];

export const BUZZWORD_SIGNALS = [
  'ninja',
  'rockstar',
  'rock star',
  'wear many hats',
  'fast-paced dynamic self-starter',
  'fast-paced',
  'dynamic self-starter',
  'self-starter',
  'unlimited earning potential',
  'synergy',
  'guru',
  'wizard',
  'work hard play hard',
  'hustle',
];

export const COMPENSATION_BAND_REGEX =
  /(?:CHF|EUR|USD|GBP|\$|€|£)\s?\d{2,3}(?:[,.]\d{3}|k)(?:\s*[-–—to]+\s*(?:CHF|EUR|USD|GBP|\$|€|£)?\s?\d{2,3}(?:[,.]\d{3}|k))?/i;
