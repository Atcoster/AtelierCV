import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const SCAN_DIRS = ['src', 'tests', 'docs', 'extensions', 'desktop', 'scripts', '.github', 'public'];
const ROOT_FILES = [
  'README.md',
  'CHANGELOG.md',
  'CONTRIBUTING.md',
  'SECURITY.md',
  'CODE_OF_CONDUCT.md',
  'package.json',
  'index.html',
  'vite.config.ts',
  'Dockerfile',
  'docker-compose.yml',
  '.env.example',
];
const SKIP_DIRS = new Set(['node_modules', 'dist', 'release', 'app-bundle', 'coverage', '.git']);
const SKIP_FILES = new Set(['pnpm-lock.yaml', 'package-lock.json']);
const TEXT_EXTS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.json',
  '.md',
  '.yml',
  '.yaml',
  '.html',
  '.css',
  '.txt',
  '.webmanifest',
  '.example',
]);

const LOCAL_HOME_PATH_RE = /(?:[A-Za-z]:[\\/]{1,2}Users[\\/]{1,2}|\/Users\/|\/home\/)([A-Za-z0-9._-]+)/g;
const PATH_PLACEHOLDERS = new Set(['user', 'username', 'yourname', 'your-user', 'node', 'runner']);
const SECRET_PREFIX_RE =
  /(?:sk-proj-[A-Za-z0-9_-]{20,}|sk-ant-[A-Za-z0-9_-]{20,}|AIzaSy[0-9A-Za-z_-]{30,}|ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{20,}|gho_[A-Za-z0-9]{20,}|sk_live_[A-Za-z0-9]{20,}|xox[bp]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----)/g;
const TEST_MOCK_TOKEN_RE = /(?:test|fake|dummy|sample|local|atelier|never|example|secret|unused|must-not-leak)/i;

function loadLocalBlocklist() {
  const blocklistPath = path.join(rootDir, '.hygiene-blocklist.local');
  if (!fs.existsSync(blocklistPath)) return [];
  return fs
    .readFileSync(blocklistPath, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim().toLowerCase())
    .filter((line) => line.length >= 3 && !line.startsWith('#'));
}

function collectFiles(relDir, out) {
  const fullDir = path.join(rootDir, relDir);
  if (!fs.existsSync(fullDir)) return;
  for (const entry of fs.readdirSync(fullDir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name) || SKIP_FILES.has(entry.name)) continue;
    const relPath = path.join(relDir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(relPath, out);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (TEXT_EXTS.has(ext) || entry.name === 'Dockerfile' || entry.name === 'docker-compose.yml') {
        out.push(relPath);
      }
    }
  }
}

const files = [];
for (const dir of SCAN_DIRS) collectFiles(dir, files);
for (const file of ROOT_FILES) {
  if (fs.existsSync(path.join(rootDir, file))) files.push(file);
}

const blocklist = loadLocalBlocklist();
const violations = [];

for (const relFile of files) {
  const content = fs.readFileSync(path.join(rootDir, relFile), 'utf8');
  const lines = content.split(/\r?\n/);
  const isTestFile = relFile.startsWith(`tests${path.sep}`) || relFile.startsWith('tests/');

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const lineNo = i + 1;

    LOCAL_HOME_PATH_RE.lastIndex = 0;
    let match;
    while ((match = LOCAL_HOME_PATH_RE.exec(line)) !== null) {
      const userSeg = (match[1] || '').toLowerCase();
      if (!PATH_PLACEHOLDERS.has(userSeg)) {
        violations.push(`${relFile}:${lineNo} — local OS home path detected (use relative path or placeholder)`);
      }
    }

    SECRET_PREFIX_RE.lastIndex = 0;
    let secretMatch;
    while ((secretMatch = SECRET_PREFIX_RE.exec(line)) !== null) {
      if (!isTestFile || !TEST_MOCK_TOKEN_RE.test(secretMatch[0])) {
        violations.push(`${relFile}:${lineNo} — potential credential or private key detected [REDACTED]`);
      }
    }

    if (blocklist.length > 0) {
      const lower = line.toLowerCase();
      for (let bIdx = 0; bIdx < blocklist.length; bIdx += 1) {
        if (lower.includes(blocklist[bIdx])) {
          violations.push(`${relFile}:${lineNo} — matched local blocklist rule #${bIdx + 1} [REDACTED]`);
          break;
        }
      }
    }
  }
}

if (violations.length > 0) {
  console.error(`ERROR: Repository hygiene check failed (${violations.length} violation(s)):`);
  for (const v of violations) console.error(`  - ${v}`);
  process.exit(1);
}

console.log(`OK: ${files.length} file(s) checked (no leaked credentials, local paths, or blocked strings).`);
