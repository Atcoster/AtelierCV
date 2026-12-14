import fs from 'node:fs';
import path from 'node:path';

const IGNORED_DIRS = new Set(['node_modules', 'dist', 'coverage', '.git']);

const countLines = (text) =>
  text.length === 0 ? 0 : text.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n').length;

const isTargetFile = (fileName) => {
  const lower = fileName.toLowerCase();
  if (!lower.endsWith('.ts') && !lower.endsWith('.tsx')) return false;
  return !lower.endsWith('.test.ts') && !lower.endsWith('.test.tsx') && !lower.endsWith('.d.ts');
};

function parseArgs(argv) {
  let maxLines = 200;
  const scopes = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--max' && i + 1 < argv.length) {
      maxLines = Number(argv[++i]);
    } else if (arg.startsWith('--max=')) {
      maxLines = Number(arg.slice(6));
    } else if (arg === '--scope' && i + 1 < argv.length) {
      scopes.push(argv[++i]);
    } else if (arg.startsWith('--scope=')) {
      scopes.push(arg.slice(8));
    } else {
      throw new Error(`Unknown or incomplete argument: ${arg}`);
    }
  }
  if (!Number.isInteger(maxLines) || maxLines <= 0) {
    throw new Error(`Invalid --max value: ${maxLines}`);
  }
  return { maxLines, scopes: scopes.length > 0 ? scopes : ['src'] };
}

function collectFiles(targetPath, seen, out) {
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) {
    if (isTargetFile(path.basename(targetPath)) && !seen.has(targetPath)) {
      seen.add(targetPath);
      out.push(targetPath);
    }
    return;
  }
  if (!stat.isDirectory()) return;
  for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
    const fullPath = path.join(targetPath, entry.name);
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) collectFiles(fullPath, seen, out);
    } else if (entry.isFile() && isTargetFile(entry.name) && !seen.has(fullPath)) {
      seen.add(fullPath);
      out.push(fullPath);
    }
  }
}

function main() {
  const cwd = process.cwd();
  const { maxLines, scopes } = parseArgs(process.argv.slice(2));
  const files = [];
  const seen = new Set();
  for (const scope of scopes) {
    collectFiles(path.resolve(cwd, scope), seen, files);
  }

  const violations = [];
  for (const filePath of files) {
    const lines = countLines(fs.readFileSync(filePath, 'utf8'));
    if (lines > maxLines) {
      violations.push({
        lines,
        relPath: path.relative(cwd, filePath).split(path.sep).join('/'),
      });
    }
  }

  violations.sort((a, b) => b.lines - a.lines || a.relPath.localeCompare(b.relPath));
  if (violations.length > 0) {
    const details = violations.map((v) => `  ${v.lines}\t${v.relPath}`).join('\n');
    console.error(`Found ${violations.length} file(s) exceeding ${maxLines} lines:\n${details}`);
    process.exit(1);
  }
  console.log(`OK: ${files.length} source file(s) checked (all <= ${maxLines} lines).`);
}

main();
