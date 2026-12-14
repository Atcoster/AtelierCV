import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const rootDir = resolve(import.meta.dirname, '..');
const vpCli = resolve(rootDir, 'node_modules/vite-plus/bin/vp');

function runStep(label, args) {
  console.log(`\n==> ${label}: vp ${args.join(' ')}`);
  const result = spawnSync(process.execPath, [vpCli, ...args], {
    cwd: rootDir,
    stdio: 'inherit',
  });

  if (result.error) {
    console.error(`[${label}] failed:`, result.error);
    process.exit(1);
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

runStep('client', ['build']);
runStep('server', ['pack']);
