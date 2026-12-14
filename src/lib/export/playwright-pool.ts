import { chromium, type Browser } from 'playwright-core';

const IDLE_CLOSE_MS = 180_000;

let cachedBrowser: Browser | null = null;
let cachedExecutablePath = '';
let launchPromise: Promise<Browser> | null = null;
let activeContexts = 0;
let idleTimer: ReturnType<typeof setTimeout> | null = null;

function clearIdleTimer(): void {
  if (idleTimer !== null) {
    clearTimeout(idleTimer);
    idleTimer = null;
  }
}

function scheduleIdleClose(): void {
  clearIdleTimer();
  if (activeContexts > 0 || !cachedBrowser) return;
  idleTimer = setTimeout(() => {
    idleTimer = null;
    if (activeContexts > 0 || !cachedBrowser) return;
    const toClose = cachedBrowser;
    cachedBrowser = null;
    cachedExecutablePath = '';
    void toClose.close().catch(() => undefined);
  }, IDLE_CLOSE_MS);
  if (typeof idleTimer.unref === 'function') {
    idleTimer.unref();
  }
}

/**
 * Acquires a pooled headless Chromium instance for PDF rendering, reusing an existing
 * warm browser process across exports and auto-respawning if disconnected.
 */
export async function acquirePooledBrowser(
  executablePath: string,
  launchArgs: string[],
): Promise<Browser> {
  clearIdleTimer();

  if (cachedBrowser && cachedExecutablePath === executablePath && cachedBrowser.isConnected()) {
    activeContexts += 1;
    return cachedBrowser;
  }

  if (cachedBrowser && (!cachedBrowser.isConnected() || cachedExecutablePath !== executablePath)) {
    const stale = cachedBrowser;
    cachedBrowser = null;
    cachedExecutablePath = '';
    void stale.close().catch(() => undefined);
  }

  if (!launchPromise) {
    launchPromise = chromium
      .launch({ executablePath, headless: true, args: launchArgs })
      .then((browser) => {
        cachedBrowser = browser;
        cachedExecutablePath = executablePath;
        browser.on('disconnected', () => {
          if (cachedBrowser === browser) {
            cachedBrowser = null;
            cachedExecutablePath = '';
          }
          clearIdleTimer();
        });
        return browser;
      })
      .finally(() => {
        launchPromise = null;
      });
  }

  const browser = await launchPromise;
  activeContexts += 1;
  return browser;
}

/** Releases a browser context lease and starts the idle shutdown timer when unused. */
export function releasePooledBrowser(): void {
  activeContexts = Math.max(0, activeContexts - 1);
  scheduleIdleClose();
}
