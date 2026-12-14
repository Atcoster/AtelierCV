import fs from 'node:fs';
import { findInstalledBrowser, getBrowserCandidates } from './browser-candidates';
import { acquirePooledBrowser, releasePooledBrowser } from './playwright-pool';

export { findInstalledBrowser, getBrowserCandidates };

type ElectronPrintPdfFn = (input: {
  printPath: string;
  origins: string[];
  widthMm: number;
  heightMm: number;
}) => Promise<Buffer>;

const MAX_CONCURRENT_CHROMIUM = 2;
let activeChromiumCount = 0;
let lastWorkingOrigin: string | null = null;
const chromiumWaitQueue: Array<() => void> = [];

async function withChromiumSlot<T>(task: () => Promise<T>): Promise<T> {
  if (activeChromiumCount >= MAX_CONCURRENT_CHROMIUM) {
    await new Promise<void>((resolve) => chromiumWaitQueue.push(resolve));
  }
  activeChromiumCount += 1;
  try {
    return await task();
  } finally {
    activeChromiumCount = Math.max(0, activeChromiumCount - 1);
    chromiumWaitQueue.shift()?.();
  }
}

function parseHttpUrl(raw?: string | null): URL | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed : null;
  } catch {
    return null;
  }
}

/** Validates that a raw URL resolves to a local loopback HTTP(S) origin to prevent SSRF. */
export function isLoopbackOrigin(raw: string): string | null {
  const parsed = parseHttpUrl(raw);
  if (!parsed) return null;
  const host = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host === '::1' ? parsed.origin : null;
}

/** Builds an ordered, deduplicated list of local origin candidates for Playwright PDF print routes. */
export function buildPrintOriginCandidates(input?: {
  baseUrl?: string;
  baseUrls?: string[];
}): string[] {
  const port = process.env.PORT?.trim() || '3000';
  const rawCandidates: Array<string | undefined> = [
    process.env.INTERNAL_APP_URL?.trim(),
    ...(input?.baseUrls ?? []),
    input?.baseUrl,
    `http://localhost:${port}`,
    `http://127.0.0.1:${port}`,
    `http://[::1]:${port}`,
  ];
  const seen = new Set<string>();
  const origins: string[] = [];
  for (const candidate of rawCandidates) {
    const origin = parseHttpUrl(candidate)?.origin.replace(/\/$/, '');
    if (origin && !seen.has(origin)) {
      seen.add(origin);
      origins.push(origin);
    }
  }
  return origins;
}

/** Renders a local `/print/*` route to an exact-color vector PDF buffer using headless Chromium. */
export async function printPathWithPlaywright(input: {
  printPath: string;
  origins: string[];
  widthMm: number;
  heightMm: number;
}): Promise<Buffer> {
  if (input.origins.length === 0) throw new Error('No valid print origin candidates configured.');

  const safeOrigins = input.origins
    .map((o) => isLoopbackOrigin(o))
    .filter((o): o is string => Boolean(o));

  const electronPrint = (globalThis as { __atelierElectronPrintPdf?: ElectronPrintPdfFn })
    .__atelierElectronPrintPdf;
  if (typeof electronPrint === 'function') {
    if (safeOrigins.length === 0) throw new Error('No loopback print origins allowed.');
    return withChromiumSlot(() => electronPrint({ ...input, origins: safeOrigins }));
  }

  const executablePath = findInstalledBrowser();
  if (!executablePath) throw new Error('No local Chromium/Chrome/Edge executable found.');

  return withChromiumSlot(async () => {
    const launchArgs = ['--disable-gpu', '--disable-dev-shm-usage'];
    const isContainerized =
      process.env.CONTAINER === 'true' ||
      (process.platform === 'linux' && fs.existsSync('/.dockerenv'));
    if (process.env.CHROMIUM_NO_SANDBOX === 'true' || isContainerized) {
      launchArgs.unshift('--no-sandbox');
    }
    const browser = await acquirePooledBrowser(executablePath, launchArgs);
    const context = await browser.newContext({ viewport: { width: 1200, height: 1600 } });
    try {
      const allowedOrigins = new Set(
        input.origins.map((o) => isLoopbackOrigin(o)).filter((o): o is string => Boolean(o)),
      );
      const orderedOrigins =
        lastWorkingOrigin && input.origins.includes(lastWorkingOrigin)
          ? [lastWorkingOrigin, ...input.origins.filter((o) => o !== lastWorkingOrigin)]
          : input.origins;
      const page = await context.newPage();
      await page.route('**/*', async (route) => {
        const rawUrl = route.request().url();
        if (rawUrl.startsWith('data:') || rawUrl.startsWith('blob:')) {
          await route.continue();
          return;
        }
        try {
          if (allowedOrigins.has(new URL(rawUrl).origin)) {
            await route.continue();
            return;
          }
        } catch {
          // Abort malformed URLs
        }
        await route.abort();
      });
      let lastError = 'Unknown navigation failure';

      for (const origin of orderedOrigins) {
        try {
          const response = await page.goto(`${origin.replace(/\/$/, '')}${input.printPath}`, {
            waitUntil: 'domcontentloaded',
            timeout: 18_000,
          });
          if (!response || response.status() >= 400) {
            lastError = `Print route ${origin} returned HTTP ${response?.status() ?? 'no-response'}`;
            continue;
          }
          await page.waitForSelector('[data-print-ready="true"]', { timeout: 15_000 });
          await page.evaluate(async () => { await document.fonts.ready; });
          await page.emulateMedia({ media: 'print' });
          const pdfBytes = await page.pdf({
            width: `${input.widthMm}mm`,
            height: `${input.heightMm}mm`,
            printBackground: true,
            preferCSSPageSize: true,
            margin: { top: '0mm', right: '0mm', bottom: '0mm', left: '0mm' },
          });
          lastWorkingOrigin = origin;
          return Buffer.from(pdfBytes);
        } catch (err) {
          lastError = err instanceof Error ? err.message : 'Unknown Playwright navigation error';
        }
      }
      throw new Error(`Playwright PDF failed across [${orderedOrigins.join(', ')}]: ${lastError}`);
    } finally {
      await context.close().catch(() => undefined);
      releasePooledBrowser();
    }
  });
}
