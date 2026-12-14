import type * as React from 'react';
import {
  isAllowedPhotoDataUrl,
  type CVPhotoSettings,
  type PhotoFrameStyle,
  type ProfilePhotoConfig,
} from '@/types';
import { formatLocalizedCvDate, formatLocalizedDateRange } from '@/lib/i18n/cv-labels';
import type { AppLocale } from '@/lib/i18n/locales';

export const MM_TO_PX = 96 / 25.4;

export function mmToPx(mm: number): number {
  return Math.round(mm * MM_TO_PX * 100) / 100;
}

export function formatCvDate(raw: string, locale: AppLocale = 'en'): string {
  return formatLocalizedCvDate(raw, locale);
}

export function formatDateRange(
  start?: string,
  end?: string,
  isCurrent?: boolean,
  locale: AppLocale = 'en',
): string {
  return formatLocalizedDateRange(start, end, isCurrent, locale);
}

export function displayUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return trimmed
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/$/, '');
}

const ALLOWED_LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

/**
 * Validates and normalizes external/contact links via `new URL()` protocol allowlisting
 * (`http:`, `https:`, `mailto:`, `tel:`), rejecting `javascript:`, `data:`, and malformed URIs.
 */
export function resolveSafeHref(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  if (trimmed.includes('@') && !trimmed.includes(' ') && !trimmed.includes(':')) {
    return `mailto:${trimmed}`;
  }

  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(trimmed)
    ? trimmed
    : /^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)
      ? `https://${trimmed}`
      : '';

  if (!candidate) return '';

  try {
    const parsed = new URL(candidate);
    if (!ALLOWED_LINK_PROTOCOLS.has(parsed.protocol)) {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export function getInitials(name: string): string {
  const cleaned = name.replace(/\(.*?\)/g, '').trim();
  if (!cleaned) return 'CV';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

export function resolvePhotoSource(photoConfig?: ProfilePhotoConfig): string | null {
  if (!photoConfig) return null;
  if (photoConfig.dataUrl && isAllowedPhotoDataUrl(photoConfig.dataUrl)) {
    return photoConfig.dataUrl;
  }
  if (photoConfig.assetId) {
    return `/api/assets/avatar?id=${encodeURIComponent(photoConfig.assetId)}`;
  }
  return null;
}

export function getPhotoFrameDimensions(
  frame: PhotoFrameStyle,
  sizePx: number,
): { width: number; height: number; borderRadius: string } {
  switch (frame) {
    case 'circle':
      return { width: sizePx, height: sizePx, borderRadius: '9999px' };
    case 'square':
      return { width: sizePx, height: sizePx, borderRadius: '2px' };
    case 'rounded':
      return { width: sizePx, height: sizePx, borderRadius: '10px' };
    case 'editorial-portrait':
      return {
        width: Math.round(sizePx * 0.88),
        height: Math.round(sizePx * 1.15),
        borderRadius: '4px',
      };
    case 'compact-headshot':
      return {
        width: Math.round(sizePx * 0.9),
        height: Math.round(sizePx * 0.9),
        borderRadius: '8px',
      };
    case 'arch-bottom':
      return {
        width: Math.round(sizePx * 0.88),
        height: Math.round(sizePx * 1.16),
        borderRadius: '0 0 9999px 9999px',
      };
    case 'none':
    default:
      return { width: 0, height: 0, borderRadius: '0px' };
  }
}

export function getPhotoImageStyle(
  photoSettings: CVPhotoSettings,
  photoConfig?: ProfilePhotoConfig,
): React.CSSProperties {
  const zoom = Math.max(1, Math.min(3, photoSettings.zoom || photoConfig?.cropZoom || 1));
  const panX = photoSettings.panX ?? photoConfig?.cropX ?? 0;
  const panY = photoSettings.panY ?? photoConfig?.cropY ?? 0;
  return {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    objectPosition: `${50 + panX * 0.4}% ${50 + panY * 0.4}%`,
    transform: `scale(${zoom})`,
    transformOrigin: 'center center',
    filter: photoSettings.grayscale ? 'grayscale(100%)' : undefined,
  };
}
