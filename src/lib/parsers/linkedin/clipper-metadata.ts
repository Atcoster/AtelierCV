import crypto from 'node:crypto';
import { z } from 'zod';
import type { CareerProfile } from '@/types';
import {
  MAX_CLIP_PHOTO_DATA_URL_CHARS,
  type LinkedInClipContactHints,
  type LinkedInClipHeroHints,
} from './clipper-protocol';

const LINKEDIN_URL_REGEX = /^https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[^\s]+$/i;
const HTTP_URL_REGEX = /^https?:\/\/[^\s]+$/i;
const RASTER_PHOTO_DATA_URI_REGEX = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i;
const HERO_NOISE_HEADLINE_REGEX = /(?:^|\b)(?:he\/him|she\/her|they\/them|\d+(?:st|nd|rd|th)|connections|followers)(?:\b|$)/i;

export const LinkedInClipContactHintsSchema = z.object({
  email: z.string().max(160).optional(),
  phone: z.string().max(64).optional(),
  website: z.string().max(500).regex(HTTP_URL_REGEX).optional(),
  githubUrl: z.string().max(500).regex(HTTP_URL_REGEX).optional(),
  links: z
    .array(
      z.object({
        label: z.string().max(60),
        url: z.string().max(500).regex(HTTP_URL_REGEX),
      }),
    )
    .max(8)
    .optional(),
});

export const LinkedInClipHeroHintsSchema = z.object({
  fullName: z.string().max(120).optional(),
  headline: z.string().max(220).optional(),
  location: z.string().max(160).optional(),
});

export function isAllowedClipPhotoDataUrl(val: string | null | undefined): boolean {
  if (!val) return true;
  return val.length <= MAX_CLIP_PHOTO_DATA_URL_CHARS && RASTER_PHOTO_DATA_URI_REGEX.test(val);
}

export const LinkedInJsonRequestSchema = z.object({
  mode: z.enum(['url', 'text']).optional(),
  url: z.string().max(2000).optional(),
  text: z.string().max(120_000).optional(),
  sourceUrl: z.string().max(2000).optional(),
  photoDataUrl: z.string().max(2_000_000).refine(isAllowedClipPhotoDataUrl).optional(),
  contactHints: LinkedInClipContactHintsSchema.optional(),
  heroHints: LinkedInClipHeroHintsSchema.optional(),
});

/**
 * Merges verified LinkedIn Clipper metadata (profile URL, hero fields, contact modal fields,
 * and raster avatar) into a parsed CareerProfile without overwriting rich extracted values.
 */
export function applyClipMetadataToProfile(
  profile: CareerProfile,
  meta: {
    sourceUrl?: string;
    photoDataUrl?: string;
    contactHints?: LinkedInClipContactHints;
    heroHints?: LinkedInClipHeroHints;
  },
): void {
  const pd = profile.personalDetails;
  const sourceUrl = meta.sourceUrl?.trim() ?? '';
  if (sourceUrl && LINKEDIN_URL_REGEX.test(sourceUrl)) {
    pd.linkedinUrl = sourceUrl;
  }

  const hero = meta.heroHints;
  if (hero) {
    if (!pd.fullName.trim() && hero.fullName?.trim()) {
      pd.fullName = hero.fullName.trim();
    }
    if (!pd.location.trim() && hero.location?.trim()) {
      pd.location = hero.location.trim();
    }
    if (hero.headline?.trim() && (!profile.headline.trim() || !HERO_NOISE_HEADLINE_REGEX.test(hero.headline))) {
      profile.headline = hero.headline.trim();
    }
  }

  const hints = meta.contactHints;
  if (hints) {
    if (!pd.email.trim() && hints.email?.trim() && hints.email.includes('@')) {
      pd.email = hints.email.trim();
    }
    if (!pd.phone.trim() && hints.phone?.trim()) {
      pd.phone = hints.phone.trim();
    }
    if (!pd.website.trim() && hints.website?.trim()) {
      pd.website = hints.website.trim();
    }
    if (!pd.githubUrl.trim() && hints.githubUrl?.trim()) {
      pd.githubUrl = hints.githubUrl.trim();
    }
    if (Array.isArray(hints.links) && hints.links.length > 0) {
      const seen = new Set(pd.links.map((l) => l.url.trim().toLowerCase()));
      for (const link of hints.links) {
        const cleanUrl = link.url.trim();
        const key = cleanUrl.toLowerCase();
        if (!cleanUrl || seen.has(key)) continue;
        seen.add(key);
        pd.links.push({
          id: `lnk-${crypto.randomUUID().slice(0, 8)}`,
          label: link.label.trim() || 'Link',
          url: cleanUrl,
        });
      }
    }
  }

  const photo = meta.photoDataUrl?.trim() ?? '';
  if (photo && isAllowedClipPhotoDataUrl(photo) && RASTER_PHOTO_DATA_URI_REGEX.test(photo)) {
    pd.photoConfig = {
      ...pd.photoConfig,
      assetId: null,
      dataUrl: photo,
      alt: pd.fullName.trim() || pd.photoConfig.alt || 'Profile portrait',
    };
  }
}
