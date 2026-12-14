import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

/** Returns ordered browser executable path candidates across Windows, macOS, and Linux. */
export function getBrowserCandidates(): string[] {
  let playwrightBundled: string | undefined;
  try {
    playwrightBundled = chromium.executablePath();
  } catch {
    playwrightBundled = undefined;
  }

  const localAppData = process.env.LOCALAPPDATA?.trim();
  const winUserChrome = localAppData
    ? path.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe')
    : undefined;

  return [
    process.env.CHROME_EXECUTABLE_PATH,
    process.env.CHROMIUM_EXECUTABLE_PATH,
    playwrightBundled,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    winUserChrome,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/Applications/Arc.app/Contents/MacOS/Arc',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge',
  ].filter((p): p is string => Boolean(p && p.trim()));
}

/** Locates an installed Chromium, Chrome, Edge, Brave, or Arc binary across Windows, macOS, and Linux. */
export function findInstalledBrowser(): string | null {
  for (const candidate of getBrowserCandidates()) {
    try {
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    } catch {
      // Ignore permission or path errors and inspect remaining candidates
    }
  }
  return null;
}
