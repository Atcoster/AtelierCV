import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const desktopDir = path.resolve(import.meta.dirname, '..');
const rootDir = path.resolve(desktopDir, '..');
const bundleDir = path.join(desktopDir, 'app-bundle');

const CLIENT_ONLY_DEPS = new Set([
  'pdfjs-dist',
  'lucide-react',
  'react-dom',
  'react-router',
  'recharts',
]);

function runOrThrow(cmd, args, cwd) {
  const useWinCmd = process.platform === 'win32' && cmd !== process.execPath;
  const execCmd = useWinCmd ? process.env.ComSpec || 'cmd.exe' : cmd;
  const execArgs = useWinCmd ? ['/d', '/s', '/c', `${cmd} ${args.join(' ')}`] : args;
  const result = spawnSync(execCmd, execArgs, {
    cwd,
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Command failed (${result.status}): ${cmd} ${args.join(' ')}`);
  }
}

function resolveInstalledVersion(pkgName, fallbackVersion) {
  try {
    const pkgJsonPath = path.join(rootDir, 'node_modules', ...pkgName.split('/'), 'package.json');
    if (fs.existsSync(pkgJsonPath)) {
      const parsed = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
      if (typeof parsed.version === 'string' && parsed.version) {
        return parsed.version;
      }
    }
  } catch {
    // Fall back to root package.json version spec if nested store layout differs
  }
  return fallbackVersion;
}

console.log('==> Building AtelierCV client and server bundle...');
runOrThrow(process.execPath, [path.join(rootDir, 'scripts', 'build.mjs')], rootDir);

console.log('==> Preparing desktop/app-bundle...');
fs.rmSync(bundleDir, { recursive: true, force: true });
fs.mkdirSync(path.join(bundleDir, 'dist', 'server'), { recursive: true });

fs.cpSync(path.join(rootDir, 'dist', 'client'), path.join(bundleDir, 'dist', 'client'), {
  recursive: true,
});
fs.copyFileSync(
  path.join(rootDir, 'dist', 'server', 'index.mjs'),
  path.join(bundleDir, 'dist', 'server', 'index.mjs'),
);

const rootPkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const runtimeDeps = {};
for (const [pkgName, version] of Object.entries(rootPkg.dependencies || {})) {
  if (
    pkgName.startsWith('@fontsource/') ||
    pkgName.startsWith('@fontsource-variable/') ||
    CLIENT_ONLY_DEPS.has(pkgName)
  ) {
    continue;
  }
  runtimeDeps[pkgName] = resolveInstalledVersion(pkgName, version);
}

fs.writeFileSync(
  path.join(bundleDir, 'package.json'),
  JSON.stringify(
    {
      name: 'ateliercv-runtime',
      version: rootPkg.version || '0.1.0',
      private: true,
      type: 'module',
      dependencies: runtimeDeps,
    },
    null,
    2,
  ),
);

console.log('==> Installing runtime dependencies inside desktop/app-bundle...');
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
runOrThrow(
  npmCmd,
  ['install', '--omit=dev', '--ignore-scripts', '--no-bin-links', '--no-audit', '--no-fund'],
  bundleDir,
);
console.log('==> desktop/app-bundle ready.');
