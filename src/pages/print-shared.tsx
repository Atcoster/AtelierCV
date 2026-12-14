import * as React from 'react';

function waitNextFrame(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}

async function waitForDocumentImages(timeoutMs = 3000): Promise<void> {
  if (typeof document === 'undefined') return;
  const pending = Array.from(document.images).filter((img) => !img.complete);
  if (pending.length === 0) return;

  await Promise.race([
    Promise.all(
      pending.map(
        (img) =>
          new Promise<void>((resolve) => {
            const done = () => resolve();
            img.addEventListener('load', done, { once: true });
            img.addEventListener('error', done, { once: true });
          }),
      ),
    ),
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, timeoutMs);
    }),
  ]);
}

/**
 * Waits until web fonts, embedded images, and two animation frames settle
 * before marking a standalone print view with `data-print-ready="true"`.
 */
export function usePrintReady(contentLoaded: boolean, pageHeightMm?: number): boolean {
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    if (!contentLoaded) {
      setReady(false);
      return;
    }

    let cancelled = false;

    const settle = async () => {
      try {
        if (typeof document !== 'undefined' && document.fonts?.ready) {
          await document.fonts.ready;
        }
      } catch {
        // Proceed even if font loading status rejects
      }

      await waitForDocumentImages();
      await waitNextFrame();
      await waitNextFrame();
      await waitNextFrame();

      if (!cancelled && pageHeightMm && pageHeightMm > 0) {
        const isPaginated = Boolean(document.querySelector('[data-cv-paginated="true"]'));
        if (!isPaginated) {
          const sheet = document.querySelector<HTMLElement>('.print-sheet');
          if (sheet) {
            sheet.style.minHeight = `${pageHeightMm}mm`;
            const pageHeightPx = (pageHeightMm * 96) / 25.4;
            const naturalHeight = Math.max(
              sheet.scrollHeight,
              Math.ceil(sheet.getBoundingClientRect().height),
            );
            const pageCount = Math.max(1, Math.ceil((naturalHeight - 4) / pageHeightPx));
            sheet.style.minHeight = `${(pageCount * pageHeightMm - 0.35).toFixed(2)}mm`;
            await waitNextFrame();
          }
        }
      }

      if (!cancelled) {
        setReady(true);
      }
    };

    void settle();
    return () => {
      cancelled = true;
    };
  }, [contentLoaded, pageHeightMm]);

  return ready;
}

/**
 * Builds the exact `@page` and white-canvas print stylesheet required by Playwright PDF export.
 */
export function buildPrintPageCss(widthMm: number, heightMm: number): string {
  return `
    @page {
      size: ${widthMm}mm ${heightMm}mm;
      margin: 0;
    }
    html, body {
      background: #ffffff !important;
      margin: 0 !important;
      padding: 0 !important;
    }
    *, *::before, *::after {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
  `;
}

export interface UnauthorizedPrintViewProps {
  title: string;
  body: string;
  lang?: string;
}

/**
 * Clean standalone authorization message rendered on `/print/*` routes when session or token is invalid.
 */
export function UnauthorizedPrintView({
  title,
  body,
  lang,
}: UnauthorizedPrintViewProps) {
  return (
    <main
      lang={lang}
      className="min-h-screen flex items-center justify-center bg-white p-8 text-[#181613]"
    >
      <div className="max-w-md rounded-xl border border-[#E5E1D8] bg-[#FAF9F6] p-6 text-center">
        <h1 className="text-[20px] font-semibold">{title}</h1>
        <p className="mt-2 text-[14px] text-[#4A463F]">{body}</p>
      </div>
    </main>
  );
}
