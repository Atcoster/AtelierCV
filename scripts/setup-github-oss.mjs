#!/usr/bin/env node
/**
 * Idempotently configures AtelierCV's GitHub repository for open-source hosting:
 * repo settings, topics, main/dev branch rulesets, Dependabot, Private Vulnerability
 * Reporting, and Secret Scanning + Push Protection.
 *
 * Usage:
 *   node scripts/setup-github-oss.mjs [--dry-run] [--make-public] [--repo owner/name]
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOPICS = [
  'cv', 'resume-builder', 'cover-letter', 'ats', 'self-hosted',
  'local-first', 'sqlite', 'hono', 'react', 'ollama', 'open-source',
];

function parseArgs(argv) {
  let dryRun = false;
  let makePublic = false;
  let repo = 'Atcoster/AtelierCV';
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dry-run') dryRun = true;
    else if (arg === '--make-public') makePublic = true;
    else if (arg === '--repo' && argv[i + 1]) {
      repo = argv[i + 1];
      i += 1;
    }
  }
  return { dryRun, makePublic, repo };
}

function ghApi(endpoint, method = 'GET', payload = undefined) {
  const args = ['api', endpoint];
  if (method !== 'GET') args.push('-X', method);
  if (payload !== undefined) args.push('--input', '-');
  const raw = execFileSync('gh', args, {
    cwd: ROOT,
    input: payload !== undefined ? JSON.stringify(payload) : undefined,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  return raw.trim() ? JSON.parse(raw) : null;
}

function tryStep(label, fn) {
  try {
    fn();
    console.log(`[ok]   ${label}`);
  } catch (err) {
    const msg = err?.stderr?.toString?.() || err?.message || String(err);
    console.log(`[skip] ${label} -> ${msg.split('\n').filter(Boolean)[0]}`);
  }
}

function loadJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8'));
}

function upsertRuleset(repo, relPath, dryRun) {
  const spec = loadJson(relPath);
  if (dryRun) {
    console.log(`[dry]  Would upsert ruleset "${spec.name}" from ${relPath}`);
    return;
  }
  const existing = ghApi(`repos/${repo}/rulesets`) ?? [];
  const match = Array.isArray(existing)
    ? existing.find((item) => item && item.name === spec.name)
    : undefined;
  if (match?.id) {
    ghApi(`repos/${repo}/rulesets/${match.id}`, 'PUT', spec);
    console.log(`[ok]   Updated ruleset "${spec.name}" (#${match.id})`);
  } else {
    const created = ghApi(`repos/${repo}/rulesets`, 'POST', spec);
    console.log(`[ok]   Created ruleset "${spec.name}" (#${created?.id ?? 'new'})`);
  }
}

function main() {
  const { dryRun, makePublic, repo } = parseArgs(process.argv.slice(2));
  const repoInfo = ghApi(`repos/${repo}`);
  let isPublic = repoInfo?.visibility === 'public';

  console.log(`Repository: ${repo} (current visibility: ${repoInfo?.visibility ?? 'unknown'})`);

  if (makePublic && !isPublic) {
    if (dryRun) {
      console.log('[dry]  Would set repository visibility to public');
      isPublic = true;
    } else {
      ghApi(`repos/${repo}`, 'PATCH', { visibility: 'public' });
      isPublic = true;
      console.log('[ok]   Changed repository visibility to public');
    }
  }

  if (dryRun) {
    console.log('[dry]  Would enable Discussions, delete_branch_on_merge, and topics');
  } else {
    ghApi(`repos/${repo}`, 'PATCH', {
      has_discussions: true,
      delete_branch_on_merge: true,
    });
    ghApi(`repos/${repo}/topics`, 'PUT', { names: TOPICS });
    console.log(`[ok]   Enabled Discussions, delete_branch_on_merge, and ${TOPICS.length} topics`);
  }

  if (!isPublic) {
    console.log(
      '[info] Repository is still private: GitHub Free blocks rulesets and public security toggles until public.',
    );
    console.log(
      '       When ready to launch, run: node scripts/setup-github-oss.mjs --make-public',
    );
  }

  for (const relPath of [
    '.github/rulesets/main-protection.json',
    '.github/rulesets/dev-protection.json',
  ]) {
    tryStep(`Ruleset ${path.basename(relPath)}`, () => upsertRuleset(repo, relPath, dryRun));
  }

  if (dryRun) {
    console.log('[dry]  Would enable Dependabot alerts, automated fixes, private advisories, secret scanning');
    return;
  }

  tryStep('Dependabot vulnerability alerts', () =>
    ghApi(`repos/${repo}/vulnerability-alerts`, 'PUT'),
  );
  tryStep('Dependabot automated security fixes', () =>
    ghApi(`repos/${repo}/automated-security-fixes`, 'PUT'),
  );
  tryStep('Private vulnerability reporting', () =>
    ghApi(`repos/${repo}/private-vulnerability-reporting`, 'PUT'),
  );
  tryStep('Secret scanning & push protection', () =>
    ghApi(`repos/${repo}`, 'PATCH', {
      security_and_analysis: {
        secret_scanning: { status: 'enabled' },
        secret_scanning_push_protection: { status: 'enabled' },
      },
    }),
  );
}

main();
