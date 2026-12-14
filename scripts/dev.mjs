import { spawn, spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const isWin = process.platform === 'win32';
const rootDir = resolve(import.meta.dirname, '..');
const tsxCli = resolve(rootDir, 'node_modules/tsx/dist/cli.mjs');
const vpCli = resolve(rootDir, 'node_modules/vite-plus/bin/vp');

const apiPort = process.env.API_PORT || '3001';
const webPort = process.env.PORT || '3000';

const children = [];
let shuttingDown = false;

function killTree(child) {
  if (!child || child.killed || child.exitCode !== null) return;
  if (isWin && child.pid) {
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], {
      stdio: 'ignore',
    });
  } else {
    child.kill('SIGTERM');
  }
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    killTree(child);
  }
  process.exit(exitCode);
}

function startProcess(label, args, extraEnv = {}) {
  const child = spawn(process.execPath, args, {
    cwd: rootDir,
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
  });

  children.push(child);

  child.on('exit', (code, signal) => {
    if (shuttingDown) return;
    if (code !== 0 && code !== null) {
      console.error(`[${label}] exited with code ${code}`);
      shutdown(code);
    } else if (signal) {
      shutdown(1);
    } else {
      shutdown(0);
    }
  });

  child.on('error', (err) => {
    console.error(`[${label}] failed to start:`, err);
    shutdown(1);
  });

  return child;
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

startProcess('api', [tsxCli, 'watch', 'src/server/index.ts'], {
  API_PORT: apiPort,
});

startProcess('web', [vpCli, 'dev', '--port', webPort]);
