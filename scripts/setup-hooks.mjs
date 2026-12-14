import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
if (fs.existsSync(path.join(rootDir, '.git'))) {
  try {
    execFileSync('git', ['config', 'core.hooksPath', '.githooks'], {
      cwd: rootDir,
      stdio: 'ignore',
    });
  } catch {
    // Ignore when git binary is unavailable in minimal install environments
  }
}
