import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const args = new Set(process.argv.slice(2).map((a) => a.trim()));
const STAGED_ONLY = args.has('--staged');
const PRE_PUSH = args.has('--pre-push');
const CI_COMMITS = args.has('--ci-commits');
const CHECK_GIT_EMAIL = args.has('--check-git-email') || PRE_PUSH;

const SKIP_DIRS = new Set(['node_modules', 'dist', 'release', 'app-bundle', 'coverage', '.git']);
const SKIP_FILES = new Set(['pnpm-lock.yaml', 'package-lock.json']);
const BINARY_EXTS = new Set([
  '.ico', '.woff', '.woff2', '.ttf', '.eot', '.otf', '.png', '.jpg', '.jpeg', '.webp', '.gif',
  '.avif', '.exe', '.dmg', '.appimage', '.deb', '.node', '.wasm', '.bin',
]);

const LOCAL_HOME_PATH_RE =
  /(?:[A-Za-z]:[\\/]{1,2}Users[\\/]{1,2}|\/mnt\/[a-z]\/Users\/|\/[a-z]\/Users\/|\/Users\/|\/home\/|\\\\[^\\/\s]+[\\/]Users[\\/])([A-Za-z0-9._-]+(?:\s+[A-Za-z0-9._-]+)?)/gi;
const PATH_PLACEHOLDERS = new Set(['user', 'username', 'yourname', 'your-user', 'node', 'runner']);
const SECRET_PREFIX_RE =
  /(?:sk-proj-[A-Za-z0-9_-]{20,}|sk-svcacct-[A-Za-z0-9_-]{20,}|sk-or-v1-[A-Za-z0-9]{20,}|sk-ant-[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9]{48}\b|AIzaSy[0-9A-Za-z_-]{30,}|ghp_[A-Za-z0-9]{30,}|gho_[A-Za-z0-9]{20,}|ghs_[A-Za-z0-9]{20,}|ghu_[A-Za-z0-9]{20,}|ghr_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk_live_[A-Za-z0-9]{20,}|gsk_[A-Za-z0-9]{20,}|hf_[A-Za-z0-9]{20,}|npm_[A-Za-z0-9]{20,}|xox[bp]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16}|eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)/g;
const TEST_MOCK_TOKEN_RE =
  /(?:test|fake|dummy|sample|example|unused|must-not-leak|never-be-called|never-leaked|-atelier-|-local-openai-secret|-local-anthropic-secret|-secret-key-|-secret-token-|-secret-openai-)/i;

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.([A-Za-z]{2,}))\b/g;
const ASSET_TLDS = new Set([
  'png', 'jpg', 'jpeg', 'webp', 'svg', 'gif', 'ico', 'woff', 'woff2', 'ttf',
  'css', 'js', 'mjs', 'cjs', 'ts', 'tsx', 'json', 'lock', 'yaml', 'yml',
]);
const SYNTHETIC_EMAIL_DOMAINS = new Set([
  'example.com', 'example.org', 'example.io', 'example.es', 'example.de', 'example.ch',
  'example.cz', 'example.studio', 'ejemplo.com', 'beispiel.de', 'exemple.fr', 'voorbeeld.nl',
  'correo.com', 'company.com', 'empresa.com', 'entreprise.fr', 'unternehmen.de', 'bedrijf.nl',
  'ateliercv.local', 'ateliercv.studio', 'ateliercv.test', 'ateliercv.example', 'atelier.test',
  'atelier.ch', 'atelier-local.test', 'ephemeral.ateliercv.studio', 'brightpath.example',
  'users.noreply.github.com', 'noreply.github.com', 't.dev', 'test.dev', 'vance.dev', 'vance.io',
  'helvetia.dev', 'meier.ch', 'mueller.de', 'schneider.de', 'weiss.de', 'jansen.nl', 'stripe.com',
]);
const ALLOWED_BOT_EMAILS = new Set([
  'support@github.com',
  'noreply@github.com',
  'action@github.com',
]);

const LINKEDIN_RE = /(?:linkedin\.com\/(?:in|pub)\/|media\.licdn\.com\/dms\/image\/)([A-Za-z0-9._-]+)/gi;
const SYNTHETIC_LINKEDIN_HANDLES = new Set([
  '...', 'elena-vance', 'elena-vance-ch', 'elena-vance-demo', 'elenavance',
  'elenavance-systems', 'jordanvance', 'jordan-vance', 'daan-vermeer', 'jan-de-vries',
  'john-smith', 'maria-smith', 'mayalin', 'janedoe', 'johndoe', 'test', 'test-dev',
  'your-handle', 'tu-perfil', 'ihr-profil', 'votre-profil', 'jouw-naam', 'yourname',
]);

const PNG_FORBIDDEN_CHUNKS = new Set(['tEXt', 'iTXt', 'zTXt', 'eXIf', 'tIME']);
const FORBIDDEN_PATH_RES = [
  /(?:^|\/)\.env(?:\..+)?$/i,
  /(?:^|\/)data(?:\/|$)/i,
  /(?:^|\/)\.agents(?:\/|$)/i,
  /(?:^|\/)\.hygiene-blocklist(?:\.[^/]+)?\.local$/i,
  /(?:^|\/)secrets\.json$/i,
  /\.(?:db|db-wal|db-shm|sqlite|sqlite3|pem|key|p12|pfx)$/i,
  /\.(?:pdf|docx|doc|odt|zip|7z|rar|tar|gz|xlsx|csv|sql)$/i,
];

function runGit(gitArgs, { failClosed = true, rawBuffer = false } = {}) {
  try {
    return execFileSync('git', gitArgs, {
      cwd: rootDir,
      encoding: rawBuffer ? undefined : 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (err) {
    if (failClosed) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`Required git command failed (git ${gitArgs.join(' ')}): ${msg}`);
    }
    return rawBuffer ? Buffer.alloc(0) : '';
  }
}

function splitNullPaths(buf) {
  return buf.toString('utf8').split('\0').map((s) => s.trim()).filter(Boolean);
}

function loadLocalBlocklist() {
  const blocklistPath = path.join(rootDir, '.hygiene-blocklist.local');
  if (!fs.existsSync(blocklistPath)) return [];
  return fs
    .readFileSync(blocklistPath, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim().toLowerCase())
    .filter((line) => line.length >= 3 && !line.startsWith('#'));
}

function isForbiddenRepoPath(relPath) {
  const normalized = relPath.replace(/\\/g, '/');
  if (/^\.env(?:\.[^/]+)?\.example$/i.test(path.posix.basename(normalized))) return false;
  return FORBIDDEN_PATH_RES.some((re) => re.test(normalized));
}

function walkWorkspaceFiles(relDir, out) {
  const fullDir = relDir ? path.join(rootDir, relDir) : rootDir;
  for (const entry of fs.readdirSync(fullDir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name) || SKIP_FILES.has(entry.name)) continue;
    const relPath = relDir ? path.join(relDir, entry.name) : entry.name;
    if (entry.isDirectory()) walkWorkspaceFiles(relPath, out);
    else if (entry.isFile()) out.push(relPath.replace(/\\/g, '/'));
  }
}

function looksBinary(relPath, buf) {
  const base = path.basename(relPath);
  if (SKIP_FILES.has(base)) return true;
  if (BINARY_EXTS.has(path.extname(base).toLowerCase())) return true;
  const sampleLen = Math.min(buf.length, 8192);
  for (let i = 0; i < sampleLen; i += 1) {
    if (buf[i] === 0) return true;
  }
  return false;
}

function scanImageMetadata(relPath, buf, violations) {
  const ext = path.extname(relPath).toLowerCase();
  if (ext === '.png') {
    if (buf.length < 8 || buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47) return;
    let offset = 8;
    const found = [];
    while (offset + 12 <= buf.length) {
      const len = buf.readUInt32BE(offset);
      const chunkEnd = offset + 12 + len;
      if (chunkEnd > buf.length) break;
      const type = buf.toString('ascii', offset + 4, offset + 8);
      if (PNG_FORBIDDEN_CHUNKS.has(type)) found.push(type);
      offset = chunkEnd;
    }
    if (found.length > 0) {
      violations.push(`${relPath} — PNG metadata chunk(s) "${[...new Set(found)].join(', ')}" detected`);
    }
    return;
  }

  if (ext === '.jpg' || ext === '.jpeg') {
    if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return;
    let offset = 2;
    while (offset + 4 <= buf.length && buf[offset] === 0xff) {
      const marker = buf[offset + 1];
      if (marker === 0xda || marker === 0xd9) break;
      if (marker === 0xe1 || marker === 0xed || marker === 0xfe) {
        violations.push(`${relPath} — JPEG metadata marker 0xFF${marker.toString(16).toUpperCase()} detected (strip EXIF/XMP/COM)`);
        break;
      }
      const segLen = buf.readUInt16BE(offset + 2);
      if (segLen < 2) break;
      offset += 2 + segLen;
    }
    return;
  }

  if (ext === '.webp' && buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF') {
    let offset = 12;
    while (offset + 8 <= buf.length) {
      const fourcc = buf.toString('ascii', offset, offset + 4);
      const size = buf.readUInt32LE(offset + 4);
      if (fourcc === 'EXIF' || fourcc === 'XMP ') {
        violations.push(`${relPath} — WebP metadata chunk "${fourcc}" detected (strip EXIF/XMP)`);
        break;
      }
      offset += 8 + size + (size % 2);
    }
  }
}

function scanPathForBlocklist(relPath, blocklist, violations) {
  if (blocklist.length === 0) return;
  const lower = relPath.toLowerCase();
  for (let i = 0; i < blocklist.length; i += 1) {
    if (lower.includes(blocklist[i])) {
      violations.push(`${relPath} — filename matches local blocklist rule #${i + 1} [REDACTED]`);
      break;
    }
  }
}

function scanTextContent(label, content, blocklist, violations, { isTest = false, isSelf = false } = {}) {
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const lineNo = i + 1;

    LOCAL_HOME_PATH_RE.lastIndex = 0;
    let match;
    while ((match = LOCAL_HOME_PATH_RE.exec(line)) !== null) {
      if (!PATH_PLACEHOLDERS.has((match[1] || '').trim().toLowerCase())) {
        violations.push(`${label}:${lineNo} — local OS home path detected (use relative path or placeholder)`);
      }
    }

    SECRET_PREFIX_RE.lastIndex = 0;
    let secretMatch;
    while ((secretMatch = SECRET_PREFIX_RE.exec(line)) !== null) {
      if (!isTest || !TEST_MOCK_TOKEN_RE.test(secretMatch[0])) {
        violations.push(`${label}:${lineNo} — potential credential, JWT, or private key detected [REDACTED]`);
      }
    }

    if (!isSelf) {
      EMAIL_RE.lastIndex = 0;
      let emailMatch;
      while ((emailMatch = EMAIL_RE.exec(line)) !== null) {
        const fullEmail = emailMatch[0].toLowerCase();
        const domain = (emailMatch[1] || '').toLowerCase();
        const tld = (emailMatch[2] || '').toLowerCase();
        if (ASSET_TLDS.has(tld) || ALLOWED_BOT_EMAILS.has(fullEmail)) continue;
        if (!SYNTHETIC_EMAIL_DOMAINS.has(domain)) {
          violations.push(`${label}:${lineNo} — non-synthetic email domain "@${domain}" detected [REDACTED]`);
        }
      }

      LINKEDIN_RE.lastIndex = 0;
      let liMatch;
      while ((liMatch = LINKEDIN_RE.exec(line)) !== null) {
        const handle = (liMatch[1] || '').toLowerCase();
        if (!SYNTHETIC_LINKEDIN_HANDLES.has(handle)) {
          violations.push(`${label}:${lineNo} — non-synthetic LinkedIn URL detected [REDACTED]`);
        }
      }
    }

    if (blocklist.length > 0) {
      const lower = line.toLowerCase();
      for (let bIdx = 0; bIdx < blocklist.length; bIdx += 1) {
        if (lower.includes(blocklist[bIdx])) {
          violations.push(`${label}:${lineNo} — matched local blocklist rule #${bIdx + 1} [REDACTED]`);
          break;
        }
      }
    }
  }
}

function inspectEntry(relPath, buf, blocklist, violations, sourceLabel = relPath) {
  const normalized = relPath.replace(/\\/g, '/');
  if (normalized.split('/').some((seg) => SKIP_DIRS.has(seg))) return { text: false, image: false };
  if (isForbiddenRepoPath(normalized)) {
    violations.push(`${sourceLabel} — forbidden private/secret/export file must not enter repository`);
  }
  scanPathForBlocklist(sourceLabel, blocklist, violations);
  const ext = path.extname(normalized).toLowerCase();
  if (ext === '.png' || ext === '.jpg' || ext === '.jpeg' || ext === '.webp') {
    scanImageMetadata(sourceLabel, buf, violations);
    return { text: false, image: true };
  }
  if (looksBinary(normalized, buf)) return { text: false, image: false };
  const isTest = normalized.startsWith('tests/') || normalized.includes('/__tests__/');
  const isSelf = normalized === 'scripts/check-repo-hygiene.mjs';
  scanTextContent(sourceLabel, buf.toString('utf8'), blocklist, violations, { isTest, isSelf });
  return { text: true, image: false };
}

function isSafeCommitEmail(email) {
  const lower = email.trim().toLowerCase();
  return lower.endsWith('@users.noreply.github.com') || ALLOWED_BOT_EMAILS.has(lower);
}

function checkConfiguredGitIdentity(blocklist, violations) {
  const emailsToCheck = [
    process.env.GIT_AUTHOR_EMAIL,
    process.env.GIT_COMMITTER_EMAIL,
    runGit(['config', '--get', 'user.email'], { failClosed: false }).trim(),
  ].filter(Boolean);

  if (process.env.ATELIER_ALLOW_REAL_GIT_EMAIL !== '1') {
    for (const email of emailsToCheck) {
      if (!isSafeCommitEmail(email)) {
        violations.push('Git commit email must be `*@users.noreply.github.com` (or set ATELIER_ALLOW_REAL_GIT_EMAIL=1)');
        break;
      }
    }
  }

  const namesToCheck = [
    process.env.GIT_AUTHOR_NAME,
    process.env.GIT_COMMITTER_NAME,
    runGit(['config', '--get', 'user.name'], { failClosed: false }).trim(),
  ].filter(Boolean);
  for (const name of namesToCheck) {
    scanTextContent('git-identity', name, blocklist, violations);
  }
}

function collectPrePushCommits() {
  if (!process.stdin.isTTY) {
    let stdinText = '';
    try {
      stdinText = fs.readFileSync(0, 'utf8').trim();
    } catch {
      stdinText = '';
    }
    if (stdinText) {
      const shas = new Set();
      for (const line of stdinText.split(/\r?\n/)) {
        const parts = line.trim().split(/\s+/);
        if (parts.length < 4) continue;
        const [, localSha, , remoteSha] = parts;
        if (!localSha || /^0+$/.test(localSha)) continue;
        const revArgs = /^0+$/.test(remoteSha)
          ? ['rev-list', localSha, '--not', '--remotes=origin']
          : ['rev-list', `${remoteSha}..${localSha}`];
        const out = runGit(revArgs);
        for (const sha of out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)) shas.add(sha);
      }
      return [...shas];
    }
  }
  const hasUpstream = Boolean(runGit(['rev-parse', '--abbrev-ref', '@{u}'], { failClosed: false }).trim());
  const range = hasUpstream ? '@{u}..HEAD' : 'HEAD';
  return runGit(['rev-list', range]).split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
}

function collectCiCommits() {
  const baseRef = process.env.GITHUB_BASE_REF?.trim();
  if (baseRef) {
    const out = runGit(['rev-list', `origin/${baseRef}..HEAD`], { failClosed: false });
    if (out.trim()) return out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  }
  const before = process.env.GITHUB_EVENT_BEFORE?.trim();
  if (before && !/^0+$/.test(before)) {
    const out = runGit(['rev-list', `${before}..HEAD`], { failClosed: false });
    if (out.trim()) return out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  }
  return runGit(['rev-list', 'HEAD']).split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
}

function scanCommits(shas, blocklist, violations, { scanBlobs }) {
  for (const sha of shas) {
    const meta = runGit(['show', '-s', '--format=%ae%x00%ce%x00%an%x00%cn%x00%B', sha]);
    const [ae = '', ce = '', an = '', cn = '', body = ''] = meta.split('\0');
    if (process.env.ATELIER_ALLOW_REAL_GIT_EMAIL !== '1') {
      if (!isSafeCommitEmail(ae) || !isSafeCommitEmail(ce)) {
        violations.push(`commit ${sha.slice(0, 8)} contains non-noreply author/committer email`);
      }
    }
    scanTextContent(`commit:${sha.slice(0, 8)}:meta`, `${an}\n${cn}\n${body}`, blocklist, violations);
    if (scanBlobs) {
      const filesBuf = runGit(['diff-tree', '--no-commit-id', '--name-only', '--diff-filter=ACMR', '-r', '-z', sha], { rawBuffer: true });
      for (const relPath of splitNullPaths(filesBuf)) {
        const blob = runGit(['show', `${sha}:${relPath}`], { rawBuffer: true });
        inspectEntry(relPath, blob, blocklist, violations, `${sha.slice(0, 8)}:${relPath}`);
      }
    }
  }
}

const blocklist = loadLocalBlocklist();
const violations = [];
let textCount = 0;
let imageCount = 0;

if (STAGED_ONLY) {
  const stagedBuf = runGit(['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z'], { rawBuffer: true });
  for (const relPath of splitNullPaths(stagedBuf)) {
    const blob = runGit(['show', `:${relPath}`], { rawBuffer: true });
    const res = inspectEntry(relPath, blob, blocklist, violations);
    if (res.text) textCount += 1;
    if (res.image) imageCount += 1;
  }
  if (CHECK_GIT_EMAIL) checkConfiguredGitIdentity(blocklist, violations);
} else {
  const hasGit = fs.existsSync(path.join(rootDir, '.git'));
  let paths = [];
  if (hasGit) {
    const tracked = splitNullPaths(runGit(['ls-files', '-z'], { rawBuffer: true }));
    const untracked = splitNullPaths(runGit(['ls-files', '--others', '--exclude-standard', '-z'], { rawBuffer: true }));
    paths = [...new Set([...tracked, ...untracked])];
  } else {
    walkWorkspaceFiles('', paths);
  }
  for (const relPath of paths) {
    const full = path.join(rootDir, relPath);
    if (!fs.existsSync(full) || !fs.statSync(full).isFile()) continue;
    const res = inspectEntry(relPath, fs.readFileSync(full), blocklist, violations);
    if (res.text) textCount += 1;
    if (res.image) imageCount += 1;
  }
  if (CHECK_GIT_EMAIL) checkConfiguredGitIdentity(blocklist, violations);
  if (PRE_PUSH && hasGit) scanCommits(collectPrePushCommits(), blocklist, violations, { scanBlobs: true });
  if (CI_COMMITS && hasGit) scanCommits(collectCiCommits(), blocklist, violations, { scanBlobs: false });
}

if (violations.length > 0) {
  console.error(`ERROR: Repository hygiene check failed (${violations.length} violation(s)):`);
  for (const v of violations) console.error(`  - ${v}`);
  process.exit(1);
}

console.log(
  `OK: ${textCount} text file(s) and ${imageCount} image file(s) checked${STAGED_ONLY ? ' (staged)' : ''} — clean.`,
);
