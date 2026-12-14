import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

const rootDir = process.cwd();
const clientDistDir = path.join(rootDir, 'dist', 'client');
const serverEntry = path.join(rootDir, 'dist', 'server', 'index.mjs');
const outDir = path.join(rootDir, 'docs', 'screenshots');

const STRIP_CHUNKS = new Set(['tEXt', 'iTXt', 'zTXt', 'eXIf', 'tIME']);

function stripPngMetadata(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 8 || buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47) {
    throw new Error(`Not a valid PNG file: ${filePath}`);
  }
  const parts = [buf.subarray(0, 8)];
  let offset = 8;
  while (offset + 12 <= buf.length) {
    const len = buf.readUInt32BE(offset);
    const chunkEnd = offset + 12 + len;
    if (chunkEnd > buf.length) break;
    const type = buf.toString('ascii', offset + 4, offset + 8);
    if (!STRIP_CHUNKS.has(type)) {
      parts.push(buf.subarray(offset, chunkEnd));
    }
    offset = chunkEnd;
  }
  fs.writeFileSync(filePath, Buffer.concat(parts));
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      srv.close((err) => (err ? reject(err) : resolve(addr.port)));
    });
  });
}

function findBrowserExecutable() {
  let bundled;
  try {
    bundled = chromium.executablePath();
  } catch {
    bundled = undefined;
  }
  const localAppData = process.env.LOCALAPPDATA?.trim();
  const candidates = [
    process.env.CHROME_EXECUTABLE_PATH,
    process.env.CHROMIUM_EXECUTABLE_PATH,
    bundled,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    localAppData ? path.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe') : '',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge',
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error('No local Chromium/Chrome/Edge binary found for headless screenshot capture.');
}

async function waitForServer(baseUrl, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/api/health`);
      if (res.ok) return;
    } catch {
      // Server still starting
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for server at ${baseUrl}`);
}

async function stopChildAndCleanup(child, tempDir) {
  if (child.exitCode === null && child.signalCode === null) {
    await new Promise((resolve) => {
      const timer = setTimeout(() => {
        child.kill('SIGKILL');
        resolve();
      }, 4000);
      child.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });
      child.kill('SIGTERM');
    });
  }
  fs.rmSync(tempDir, { recursive: true, force: true });
}

async function main() {
  if (!fs.existsSync(serverEntry)) {
    throw new Error('Built server missing. Run `pnpm build` before capturing screenshots.');
  }

  const executablePath = findBrowserExecutable();
  const port = await getFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ateliercv-shots-'));
  fs.mkdirSync(outDir, { recursive: true });

  const child = spawn(process.execPath, [serverEntry], {
    cwd: tempDataDir,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      PATH: process.env.PATH ?? '',
      SystemRoot: process.env.SystemRoot ?? '',
      TEMP: tempDataDir,
      TMP: tempDataDir,
      NODE_ENV: 'production',
      ATELIER_CLIENT_DIST_DIR: clientDistDir,
      HOST: '127.0.0.1',
      PORT: String(port),
      API_PORT: String(port),
      AUTH_MODE: 'accounts',
      ENABLE_DEMO_MODE: 'true',
      ALLOW_LOCAL_LLM: 'false',
      ALLOW_DEMO_SERVER_AI_KEYS: 'false',
      ATELIER_DATA_DIR: tempDataDir,
      ATELIER_DB_PATH: path.join(tempDataDir, 'atelier.db'),
      SESSION_SECRET: crypto.randomBytes(32).toString('hex'),
      APP_ENCRYPTION_KEY: crypto.randomBytes(32).toString('hex'),
      PRINT_TOKEN_SECRET: crypto.randomBytes(32).toString('hex'),
      LOG_LEVEL: 'warn',
    },
  });

  let browser;
  try {
    await waitForServer(baseUrl);
    browser = await chromium.launch({ executablePath, headless: true });
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1060 },
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();

    await page.goto(`${baseUrl}/login`, { waitUntil: 'networkidle' });
    const demoResult = await page.evaluate(async () => {
      const res = await fetch('/api/auth/demo', { method: 'POST' });
      return { ok: res.ok, status: res.status };
    });
    if (!demoResult.ok) {
      throw new Error(`Demo session creation failed with status ${demoResult.status}`);
    }

    await page.addInitScript(() => {
      localStorage.setItem('atelier-theme', 'light');
      document.documentElement.setAttribute('data-theme', 'light');
    });

    await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });
    await page.waitForSelector('h1');
    await page.waitForSelector('.recharts-wrapper svg');
    await page.evaluate(async () => {
      await document.fonts.ready;
      localStorage.setItem('atelier-theme', 'light');
      document.documentElement.setAttribute('data-theme', 'light');
    });
    await page.waitForTimeout(450);

    const lightPath = path.join(outDir, 'dashboard-light.png');
    await page.screenshot({ path: lightPath, fullPage: true });
    stripPngMetadata(lightPath);
    console.log(`Captured ${path.relative(rootDir, lightPath)} (metadata stripped)`);

    await page.evaluate(() => {
      localStorage.setItem('atelier-theme', 'dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    });
    await page.waitForTimeout(350);

    const darkPath = path.join(outDir, 'dashboard-dark.png');
    await page.screenshot({ path: darkPath, fullPage: true });
    stripPngMetadata(darkPath);
    console.log(`Captured ${path.relative(rootDir, darkPath)} (metadata stripped)`);
  } finally {
    if (browser) await browser.close().catch(() => {});
    await stopChildAndCleanup(child, tempDataDir);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
