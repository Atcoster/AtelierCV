import fs from 'node:fs';
import { chromium, type Browser, type Page } from 'playwright-core';
import { isLoopbackOrigin } from '@/lib/export/pdf-playwright';
import { downsampleRgba, POLISH_SCORE_H, POLISH_SCORE_W } from './visual-polish-helpers';

const MAX_CONCURRENT_POLISH = 1;
let activePolishCount = 0;
const polishWaitQueue: Array<() => void> = [];

/** Dedicated 1-slot semaphore so visual polish never starves PDF exports (`MAX_CONCURRENT_CHROMIUM = 2`). */
export async function withPolishSlot<T>(task: () => Promise<T>): Promise<T> {
  if (activePolishCount >= MAX_CONCURRENT_POLISH) {
    await new Promise<void>((resolve) => polishWaitQueue.push(resolve));
  }
  activePolishCount += 1;
  try {
    return await task();
  } finally {
    activePolishCount = Math.max(0, activePolishCount - 1);
    polishWaitQueue.shift()?.();
  }
}

/** Launches headless Chromium and installs a strict loopback-only route guard (zero SSRF). */
export async function openGuardedPolishPage(
  executablePath: string,
  origins: string[],
): Promise<{ browser: Browser; page: Page }> {
  const allowedOrigins = new Set(origins.map((o) => isLoopbackOrigin(o)).filter((o): o is string => Boolean(o)));
  const launchArgs = ['--disable-gpu', '--disable-dev-shm-usage'];
  const isContainerized =
    process.env.CONTAINER === 'true' || (process.platform === 'linux' && fs.existsSync('/.dockerenv'));
  if (process.env.CHROMIUM_NO_SANDBOX === 'true' || isContainerized) {
    launchArgs.unshift('--no-sandbox');
  }
  const browser = await chromium.launch({ executablePath, headless: true, args: launchArgs });
  const context = await browser.newContext({ viewport: { width: 900, height: 1280 } });
  const page = await context.newPage();
  await page.route('**/*', async (route) => {
    const rawUrl = route.request().url();
    if (rawUrl.startsWith('data:')) {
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
  return { browser, page };
}

/** Decodes an image data URL inside Chromium Canvas 2D and returns RGBA pixels + optional JPEG base64. */
export async function decodeImageInPage(
  page: Page,
  dataUrl: string,
  targetW: number,
  targetH?: number,
  jpegQuality?: number,
): Promise<{ rgba: Uint8ClampedArray; w: number; h: number; jpegBase64?: string }> {
  const res = await page.evaluate(
    async ({ url, w, h, q }) => {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image decode failed'));
        img.src = url;
      });
      const outW = w;
      const outH = h ?? Math.max(1, Math.round((w * (img.naturalHeight || 792)) / Math.max(1, img.naturalWidth || 560)));
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, outW, outH);
      ctx.drawImage(img, 0, 0, outW, outH);
      const data = Array.from(ctx.getImageData(0, 0, outW, outH).data);
      let jpegBase64: string | undefined;
      if (typeof q === 'number') {
        const j = canvas.toDataURL('image/jpeg', q);
        jpegBase64 = j.slice(j.indexOf(',') + 1);
      }
      return { data, w: outW, h: outH, jpegBase64 };
    },
    { url: dataUrl, w: targetW, h: targetH, q: jpegQuality },
  );
  return { rgba: new Uint8ClampedArray(res.data), w: res.w, h: res.h, jpegBase64: res.jpegBase64 };
}

/** Navigates to `/print/template-preview/:token` on a verified loopback origin and captures RGBA + JPEG. */
export async function captureRenderedPreview(
  page: Page,
  origins: string[],
  token: string,
  includeJpeg: boolean,
): Promise<{ origin: string; rgba160: Uint8ClampedArray; jpeg560?: string }> {
  let lastError = 'Preview navigation failed';
  for (const origin of origins) {
    try {
      const response = await page.goto(`${origin.replace(/\/$/, '')}/print/template-preview/${token}`, {
        waitUntil: 'domcontentloaded',
        timeout: 14_000,
      });
      if (!response || response.status() >= 400) {
        lastError = `Preview route ${origin} returned HTTP ${response?.status() ?? 'none'}`;
        continue;
      }
      await page.waitForSelector('[data-print-ready="true"]', { timeout: 12_000 });
      await page.evaluate(async () => { await document.fonts.ready; });
      const box = await page.locator('.print-sheet').first().boundingBox();
      const clip = box
        ? { x: box.x, y: box.y, width: box.width, height: Math.min(box.height, box.width * (792 / 560)) }
        : { x: 0, y: 0, width: 794, height: 1123 };
      const pngBuffer = await page.screenshot({ type: 'png', clip });
      const pngUrl = `data:image/png;base64,${pngBuffer.toString('base64')}`;
      const decoded = await decodeImageInPage(page, pngUrl, 560, 792, includeJpeg ? 0.85 : undefined);
      return {
        origin,
        rgba160: downsampleRgba(decoded.rgba, decoded.w, decoded.h, POLISH_SCORE_W, POLISH_SCORE_H),
        jpeg560: decoded.jpegBase64,
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Playwright preview failed';
    }
  }
  throw new Error(`Visual polish calibration failed across [${origins.join(', ')}]: ${lastError}`);
}
