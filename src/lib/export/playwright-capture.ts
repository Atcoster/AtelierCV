import fs from 'node:fs';
import { acquirePooledBrowser, releasePooledBrowser } from './playwright-pool';
import { findInstalledBrowser, isLoopbackOrigin } from './pdf-playwright';

let lastWorkingCaptureOrigin: string | null = null;

/**
 * Captures every `[data-cv-page]` (or `.print-sheet`) rendered at `/print/*`
 * as high-DPI PNG buffers so DOCX `exact` mode matches the screen 100% identically.
 */
export async function capturePrintPagesAsPngs(input: {
  printPath: string;
  origins: string[];
  widthMm: number;
  heightMm: number;
  scale?: number;
}): Promise<Buffer[]> {
  const executablePath = findInstalledBrowser();
  if (!executablePath) throw new Error('No local Chromium/Chrome/Edge executable found.');
  if (input.origins.length === 0) throw new Error('No valid print origin candidates configured.');

  const widthPx = Math.max(400, Math.round((input.widthMm / 25.4) * 96));
  const heightPx = Math.max(500, Math.round((input.heightMm / 25.4) * 96));

  const launchArgs = ['--disable-gpu', '--disable-dev-shm-usage'];
  const isContainerized =
    process.env.CONTAINER === 'true' ||
    (process.platform === 'linux' && fs.existsSync('/.dockerenv'));
  if (process.env.CHROMIUM_NO_SANDBOX === 'true' || isContainerized) {
    launchArgs.unshift('--no-sandbox');
  }

  const browser = await acquirePooledBrowser(executablePath, launchArgs);
  const context = await browser.newContext({
    viewport: { width: widthPx + 40, height: heightPx + 40 },
    deviceScaleFactor: input.scale ?? 3,
  });

  try {
    const allowedOrigins = new Set(
      input.origins.map((o) => isLoopbackOrigin(o)).filter((o): o is string => Boolean(o)),
    );
    const orderedOrigins =
      lastWorkingCaptureOrigin && input.origins.includes(lastWorkingCaptureOrigin)
        ? [lastWorkingCaptureOrigin, ...input.origins.filter((o) => o !== lastWorkingCaptureOrigin)]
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
        // Ignore invalid URL
      }
      await route.abort();
    });

    let lastError = 'Unknown capture failure';
    for (const origin of orderedOrigins) {
      try {
        const res = await page.goto(`${origin.replace(/\/$/, '')}${input.printPath}`, {
          waitUntil: 'domcontentloaded',
          timeout: 18_000,
        });
        if (!res || res.status() >= 400) {
          lastError = `Print route ${origin} returned HTTP ${res?.status() ?? 'no-response'}`;
          continue;
        }
        const marker = await page.waitForSelector('[data-print-ready="true"], [data-print-error]', {
          timeout: 15_000,
        });
        const errorKind = await marker?.getAttribute('data-print-error');
        if (errorKind) {
          lastError = `Print view reported ${errorKind} on ${origin}`;
          continue;
        }
        await page.evaluate(async () => {
          await document.fonts.ready;
        });

        const pageCards = page.locator('[data-cv-page] .print-sheet');
        const cardCount = await pageCards.count();
        const targets = cardCount > 0 ? pageCards : page.locator('.print-sheet');
        const targetCount = await targets.count();
        if (targetCount === 0) {
          lastError = 'No rendered .print-sheet page element found.';
          continue;
        }

        const pngs: Buffer[] = [];
        for (let i = 0; i < targetCount; i++) {
          const shot = await targets.nth(i).screenshot({ type: 'png' });
          pngs.push(Buffer.from(shot));
        }
        lastWorkingCaptureOrigin = origin;
        return pngs;
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'Unknown Playwright capture error';
      }
    }
    throw new Error(`Playwright PNG capture failed: ${lastError}`);
  } finally {
    await context.close().catch(() => undefined);
    releasePooledBrowser();
  }
}
