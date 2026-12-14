import crypto from 'node:crypto';
import type { CVDesignConfig } from '@/types';
import type { AppLocale } from '@/lib/i18n/locales';
import { getLocalizedSampleProfile, SAMPLE_DEMO_PROFILE } from '@/lib/templates';
import { jsonError, jsonOk } from '@/server/route-helpers';

export interface ClonePreviewEntry {
  userId: string;
  designConfig: CVDesignConfig;
  locale: AppLocale;
  createdAt: number;
  expiresAt: number;
}

const PREVIEW_TTL_MS = 45_000;
const MAX_PREVIEW_ENTRIES = 16;
const TOKEN_RE = /^[a-f0-9]{48}$/;

const previewStore = new Map<string, ClonePreviewEntry>();

function sweepExpired(now = Date.now()): void {
  for (const [token, entry] of previewStore.entries()) {
    if (entry.expiresAt <= now) {
      previewStore.delete(token);
    }
  }
}

/** Creates a short-lived ephemeral preview entry (45s TTL, max 16 entries) for visual polish calibration. */
export function createClonePreviewEntry(
  userId: string,
  designConfig: CVDesignConfig,
  locale: AppLocale = 'en',
): string {
  const now = Date.now();
  sweepExpired(now);
  while (previewStore.size >= MAX_PREVIEW_ENTRIES) {
    const oldestKey = previewStore.keys().next().value;
    if (!oldestKey) break;
    previewStore.delete(oldestKey);
  }
  const token = crypto.randomBytes(24).toString('hex');
  previewStore.set(token, {
    userId,
    designConfig: structuredClone(designConfig),
    locale,
    createdAt: now,
    expiresAt: now + PREVIEW_TTL_MS,
  });
  return token;
}

/** Reads an unexpired ephemeral calibration entry without deleting it (StrictMode-safe). */
export function getClonePreviewEntry(token: string): ClonePreviewEntry | null {
  if (!TOKEN_RE.test(token)) return null;
  const entry = previewStore.get(token);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    previewStore.delete(token);
    return null;
  }
  return entry;
}

/** Immediately removes a calibration preview entry from memory. */
export function deleteClonePreviewEntry(token: string): void {
  if (token) previewStore.delete(token);
}

/** Serves synthetic localized sample profile + candidate designConfig for `/print/template-preview/:token`. */
export function getPrintTemplatePreviewData(token: string): Response {
  const entry = getClonePreviewEntry(token);
  if (!entry) {
    return jsonError('Template preview not found or expired.', 'NOT_FOUND', 404);
  }
  const profile =
    entry.locale === 'en' ? SAMPLE_DEMO_PROFILE : getLocalizedSampleProfile(entry.locale);
  return jsonOk(
    {
      designConfig: entry.designConfig,
      profile,
      locale: entry.locale,
    },
    200,
    { 'Cache-Control': 'no-store' },
  );
}
