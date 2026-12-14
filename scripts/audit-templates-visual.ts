import fs from 'node:fs';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import zlib from 'node:zlib';
import { serve } from '@hono/node-server';
import { findInstalledBrowser } from '../src/lib/export/pdf-playwright';
import { acquirePooledBrowser, releasePooledBrowser } from '../src/lib/export/playwright-pool';
import { TEMPLATES } from '../src/lib/templates';
import { createApp } from '../src/server/app';
import {
  createClonePreviewEntry,
  deleteClonePreviewEntry,
} from '../src/server/routes/clone-preview-store';

interface AuditFinding {
  templateId: string;
  templateName: string;
  locale: string;
  issues: string[];
  sheetCount: number;
  overflowPx: number;
  minContrast: number;
}

interface TextCandidate {
  text: string;
  fg: [number, number, number];
  domBg: [number, number, number];
  hasGradientOrSvgBehind: boolean;
  threshold: number;
  ratio: number;
  sampleX: number;
  sampleY: number;
}

function decodePngRgba(png: Buffer): { width: number; height: number; data: Uint8Array } | null {
  if (png.length < 33 || png.readUInt32BE(0) !== 0x89504e47) return null;
  let offset = 8;
  let width = 0;
  let height = 0;
  let colorType = 6;
  const idatChunks: Buffer[] = [];
  while (offset + 8 <= png.length) {
    const len = png.readUInt32BE(offset);
    const type = png.toString('ascii', offset + 4, offset + 8);
    const body = png.subarray(offset + 8, offset + 8 + len);
    if (type === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      colorType = body[9] ?? 6;
    } else if (type === 'IDAT') {
      idatChunks.push(body);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + len;
  }
  if (!width || !height || idatChunks.length === 0) return null;
  const bpp = colorType === 2 ? 3 : 4;
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const out = new Uint8Array(width * height * 4);
  const stride = width * bpp + 1;
  const recon = new Uint8Array(width * height * bpp);

  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * stride] ?? 0;
    for (let x = 0; x < width * bpp; x += 1) {
      const val = raw[y * stride + 1 + x] ?? 0;
      const a = x >= bpp ? recon[y * stride - y + x - bpp] ?? 0 : 0;
      const b = y > 0 ? recon[(y - 1) * width * bpp + x] ?? 0 : 0;
      const c = y > 0 && x >= bpp ? recon[(y - 1) * width * bpp + x - bpp] ?? 0 : 0;
      let p = val;
      if (filter === 1) p = (val + a) & 0xff;
      else if (filter === 2) p = (val + b) & 0xff;
      else if (filter === 3) p = (val + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) {
        const pa = Math.abs(b - c);
        const pb = Math.abs(a - c);
        const pc = Math.abs(a + b - 2 * c);
        const pr = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
        p = (val + pr) & 0xff;
      }
      recon[y * width * bpp + x] = p;
    }
    for (let px = 0; px < width; px += 1) {
      const si = y * width * bpp + px * bpp;
      const di = (y * width + px) * 4;
      out[di] = recon[si] ?? 255;
      out[di + 1] = recon[si + 1] ?? 255;
      out[di + 2] = recon[si + 2] ?? 255;
      out[di + 3] = bpp === 4 ? (recon[si + 3] ?? 255) : 255;
    }
  }
  return { width, height, data: out };
}

function contrastRatio(fg: [number, number, number], bg: [number, number, number]): number {
  const lum = (rgb: [number, number, number]) => {
    const c = rgb.map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
  };
  const l1 = lum(fg);
  const l2 = lum(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

async function runDomVisualChecks(page: import('playwright-core').Page) {
  const dom = await page.evaluate(`(() => {
    const parseRgb = (raw) => {
      const m = raw.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/i);
      if (!m) return [255, 255, 255, 1];
      return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] !== undefined ? Number(m[4]) : 1];
    };
    const relLum = (rgb) => {
      const lin = rgb.map((c) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
    };
    const blendOver = (fg, bg) => {
      const a = fg[3];
      return [
        Math.round(fg[0] * a + bg[0] * (1 - a)),
        Math.round(fg[1] * a + bg[1] * (1 - a)),
        Math.round(fg[2] * a + bg[2] * (1 - a)),
      ];
    };
    const resolveEffectiveBg = (el) => {
      const layers = [];
      let cur = el;
      let hasBgImg = false;
      while (cur) {
        const cs = getComputedStyle(cur);
        if (cs.backgroundImage && cs.backgroundImage !== 'none') hasBgImg = true;
        const parsed = parseRgb(cs.backgroundColor);
        if (parsed[3] > 0.01) layers.push(parsed);
        if (parsed[3] >= 0.99) break;
        cur = cur.parentElement;
      }
      let base = [255, 255, 255];
      for (let i = layers.length - 1; i >= 0; i -= 1) {
        base = blendOver(layers[i], base);
      }
      const hasSvg = Boolean(el.closest('.print-sheet')?.querySelector('svg[aria-hidden="true"]'));
      return { rgb: base, hasGradientOrSvgBehind: hasBgImg || hasSvg };
    };

    const sheets = Array.from(document.querySelectorAll('.print-sheet'));
    const issues = [];
    const lowContrastCandidates = [];
    let maxOverflow = 0;
    let lowestContrast = 21;

    if (sheets.length === 0) {
      return {
        issues: ['No .print-sheet rendered'],
        lowContrastCandidates,
        sheetCount: 0,
        overflowPx: 0,
        minContrast: 0,
      };
    }

    for (let idx = 0; idx < sheets.length; idx += 1) {
      const sheet = sheets[idx];
      const textLen = (sheet.textContent ?? '').trim().length;
      if (idx === 0 && textLen < 80) {
        issues.push('Sheet 1 rendered nearly empty (' + textLen + ' chars)');
      }
      const overflow = Math.max(0, sheet.scrollWidth - sheet.clientWidth);
      if (overflow > maxOverflow) maxOverflow = overflow;
      if (overflow > 3) {
        issues.push('Sheet ' + (idx + 1) + ' horizontal overflow: +' + overflow + 'px');
      }

      const sheetRect = sheet.getBoundingClientRect();
      const innerClipEl = Array.from(sheet.children).find(
        (child) => getComputedStyle(child).overflowY === 'hidden' || getComputedStyle(child).overflow === 'hidden',
      );
      const clipRect = innerClipEl ? innerClipEl.getBoundingClientRect() : sheetRect;
      const imgs = Array.from(sheet.querySelectorAll('img')).filter((img) => {
        const r = img.getBoundingClientRect();
        return r.width > 12 && r.height > 12 && r.bottom > clipRect.top && r.top < clipRect.bottom;
      });
      const textRects = [];

      const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();

      while (node) {
        const txt = (node.textContent ?? '').trim();
        const el = node.parentElement;
        if (txt.length >= 2 && el) {
          const style = getComputedStyle(el);
          if (style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0.1) {
            const range = document.createRange();
            range.selectNodeContents(node);
            const rect = range.getBoundingClientRect();
            const isVisibleInSlice =
              rect.width > 2 &&
              rect.height > 2 &&
              rect.top >= clipRect.top + 1 &&
              rect.bottom <= clipRect.bottom - 1 &&
              rect.right > clipRect.left + 1 &&
              rect.left < clipRect.right - 1;
            if (isVisibleInSlice) {
              textRects.push({ rect, text: txt.slice(0, 28) });
              const fgRaw = parseRgb(style.color);
              const resBg = resolveEffectiveBg(el);
              const domBg = resBg.rgb;
              const hasGradientOrSvgBehind = resBg.hasGradientOrSvgBehind;
              const fgRgb = blendOver(fgRaw, domBg);
              const l1 = relLum(fgRgb);
              const l2 = relLum(domBg);
              const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
              if (!hasGradientOrSvgBehind && ratio < lowestContrast) lowestContrast = ratio;
              const fontSize = parseFloat(style.fontSize) || 12;
              const isBold = parseInt(style.fontWeight, 10) >= 700;
              const threshold = fontSize >= 18 || (isBold && fontSize >= 14) ? 3.0 : 4.2;
              if (ratio < threshold) {
                lowContrastCandidates.push({
                  text: txt.slice(0, 26),
                  fg: fgRgb,
                  domBg,
                  hasGradientOrSvgBehind,
                  threshold,
                  ratio,
                  sampleX: Math.max(0, Math.round(window.scrollX + rect.left + Math.min(4, rect.width / 2))),
                  sampleY: Math.max(0, Math.round(window.scrollY + rect.top + Math.min(2, rect.height / 2))),
                });
              }
            }
          }
        }
        node = walker.nextNode();
      }

      for (const img of imgs) {
        const ir = img.getBoundingClientRect();
        for (const tr of textRects) {
          const ix = Math.max(0, Math.min(ir.right, tr.rect.right) - Math.max(ir.left, tr.rect.left));
          const iy = Math.max(0, Math.min(ir.bottom, tr.rect.bottom) - Math.max(ir.top, tr.rect.top));
          const overlapArea = ix * iy;
          const textArea = Math.max(1, tr.rect.width * tr.rect.height);
          if (overlapArea / textArea > 0.25) {
            issues.push('Photo overlaps text "' + tr.text + '" on sheet ' + (idx + 1));
            break;
          }
        }
      }
    }

    return {
      issues,
      lowContrastCandidates,
      sheetCount: sheets.length,
      overflowPx: Math.round(maxOverflow),
      minContrast: Number(lowestContrast.toFixed(2)),
    };
  })()`) as {
    issues: string[];
    lowContrastCandidates: TextCandidate[];
    sheetCount: number;
    overflowPx: number;
    minContrast: number;
  };

  if (dom.lowContrastCandidates.length === 0) {
    return {
      issues: dom.issues,
      sheetCount: dom.sheetCount,
      overflowPx: dom.overflowPx,
      minContrast: dom.minContrast,
    };
  }

  let pngDecoded: ReturnType<typeof decodePngRgba> = null;
  if (dom.lowContrastCandidates.some((c) => c.hasGradientOrSvgBehind)) {
    const shotBuf = await page.screenshot({ fullPage: true });
    pngDecoded = decodePngRgba(Buffer.from(shotBuf));
  }

  const contrastIssues: string[] = [];
  let minContrast = dom.minContrast;
  for (const cand of dom.lowContrastCandidates) {
    let effectiveRatio = cand.ratio;
    let effectiveBg = cand.domBg;
    if (cand.hasGradientOrSvgBehind && pngDecoded) {
      const sy = Math.min(pngDecoded.height - 1, Math.max(0, cand.sampleY));
      const sx = Math.min(pngDecoded.width - 1, Math.max(0, cand.sampleX));
      const offsets = [
        [0, 0],
        [-3, 0],
        [0, -2],
        [0, 6],
      ];
      let bestFromPixels = 0;
      for (const [dx, dy] of offsets) {
        const px = Math.min(pngDecoded.width - 1, Math.max(0, sx + dx!));
        const py = Math.min(pngDecoded.height - 1, Math.max(0, sy + dy!));
        const idx = (py * pngDecoded.width + px) * 4;
        const sampledBg: [number, number, number] = [
          pngDecoded.data[idx]!,
          pngDecoded.data[idx + 1]!,
          pngDecoded.data[idx + 2]!,
        ];
        const r = contrastRatio(cand.fg, sampledBg);
        if (r > bestFromPixels) {
          bestFromPixels = r;
          effectiveBg = sampledBg;
        }
      }
      effectiveRatio = bestFromPixels;
    }
    if (effectiveRatio < minContrast) minContrast = Number(effectiveRatio.toFixed(2));
    if (effectiveRatio < cand.threshold && contrastIssues.length < 4) {
      contrastIssues.push(
        `Low contrast (${effectiveRatio.toFixed(2)}:1 < ${cand.threshold}) on "${cand.text}" [fg=rgb(${cand.fg.join(',')}) bg=rgb(${effectiveBg.join(',')})]`,
      );
    }
  }

  return {
    issues: [...dom.issues, ...contrastIssues],
    sheetCount: dom.sheetCount,
    overflowPx: dom.overflowPx,
    minContrast,
  };
}

async function main() {
  process.env.NODE_ENV = 'production';
  const distDir = path.resolve(process.cwd(), 'dist', 'client');
  if (!fs.existsSync(distDir)) {
    throw new Error('Missing dist/client. Run `pnpm build` first.');
  }

  const browserPath = findInstalledBrowser();
  if (!browserPath) {
    throw new Error('No local Chromium/Chrome/Edge executable found for visual audit.');
  }

  const outDir = path.resolve(process.cwd(), '.tmp', 'template-audit');
  fs.mkdirSync(outDir, { recursive: true });

  const app = createApp();
  let server: ReturnType<typeof serve> | null = null;
  const addr = await new Promise<AddressInfo>((resolve) => {
    server = serve({ fetch: app.fetch, hostname: '127.0.0.1', port: 0 }, (info) => resolve(info));
  });
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  const browser = await acquirePooledBrowser(browserPath, ['--disable-gpu', '--disable-dev-shm-usage']);
  const context = await browser.newContext({ viewport: { width: 960, height: 1300 } });
  const page = await context.newPage();

  const findings: AuditFinding[] = [];
  const stressLocales: Array<'en' | 'de'> = ['en', 'de'];

  try {
    for (const tpl of TEMPLATES) {
      for (const locale of stressLocales) {
        if (locale === 'de' && TEMPLATES.indexOf(tpl) % 2 !== 0 && tpl.tier !== 'premium') {
          continue;
        }
        const candidateDesign = { ...tpl.defaultDesign, documentLocale: locale };
        const token = createClonePreviewEntry('audit', candidateDesign, locale);
        const pageErrors: string[] = [];
        const onPageError = (err: Error) => pageErrors.push(err.message);
        page.on('pageerror', onPageError);

        try {
          await page.goto(`${baseUrl}/print/template-preview/${token}`, {
            waitUntil: 'domcontentloaded',
            timeout: 15_000,
          });
          await page.waitForSelector('[data-print-ready="true"]', { timeout: 12_000 });
          await page.evaluate(async () => { await document.fonts.ready; });
          const res = await runDomVisualChecks(page);
          const allIssues = [...pageErrors.map((e) => `pageerror: ${e}`), ...res.issues];
          if (allIssues.length > 0) {
            await page.screenshot({
              path: path.join(outDir, `${tpl.id}-${locale}.png`),
              fullPage: true,
            });
          }
          findings.push({
            templateId: tpl.id,
            templateName: tpl.name,
            locale,
            issues: allIssues,
            sheetCount: res.sheetCount,
            overflowPx: res.overflowPx,
            minContrast: res.minContrast,
          });
        } finally {
          page.off('pageerror', onPageError);
          deleteClonePreviewEntry(token);
        }
      }
    }
  } finally {
    await context.close().catch(() => undefined);
    releasePooledBrowser();
    await browser.close().catch(() => undefined);
    await new Promise<void>((resolve) => server?.close(() => resolve()) ?? resolve());
  }

  const failing = findings.filter((f) => f.issues.length > 0);
  fs.writeFileSync(
    path.join(outDir, 'report.json'),
    JSON.stringify({ totalChecks: findings.length, failingCount: failing.length, failing, findings }, null, 2),
  );

  console.log(`Audited ${findings.length} template renders across ${TEMPLATES.length} templates.`);
  console.log(`Passing: ${findings.length - failing.length} | Failing: ${failing.length}`);
  for (const fail of failing) {
    console.log(`FAIL [${fail.templateId} (${fail.locale})]: ${fail.issues.join(' ; ')}`);
  }
  process.exit(failing.length > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
