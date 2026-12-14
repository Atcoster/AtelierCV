import { isAllowedPhotoDataUrl } from '@/types/profile-core-entries';

export const LINKEDIN_CLIP_QUERY_PARAM = 'linkedinClip';
export const CLIP_READY_TYPE = 'ATELIER_CLIP_READY';
export const CLIP_PAYLOAD_TYPE = 'ATELIER_CLIP_PAYLOAD';
export const CLIP_STORAGE_KEY = 'atelier_pending_linkedin_clip';
export const MAX_CLIP_TEXT_CHARS = 120_000;
export const MAX_CLIP_PHOTO_DATA_URL_CHARS = 2_000_000;

export interface LinkedInClipContactLink {
  label: string;
  url: string;
}

export interface LinkedInClipContactHints {
  email?: string;
  phone?: string;
  website?: string;
  githubUrl?: string;
  links?: LinkedInClipContactLink[];
}

export interface LinkedInClipHeroHints {
  fullName?: string;
  headline?: string;
  location?: string;
}

export interface LinkedInClipPayload {
  text: string;
  sourceUrl?: string;
  photoDataUrl?: string;
  contactHints?: LinkedInClipContactHints;
  heroHints?: LinkedInClipHeroHints;
}

const LINKEDIN_HOST_RE = /^(?:[a-z]{2,3}\.|www\.)?linkedin\.com$/i;
const LINKEDIN_PROFILE_URL_RE = /^https:\/\/(?:[a-z]{2,3}\.|www\.)?linkedin\.com\/in\/[^\s/?#]+/i;
const HTTP_URL_RE = /^https?:\/\/[^\s]+$/i;

function sanitizeHttpUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim().slice(0, 500);
  if (!HTTP_URL_RE.test(trimmed)) return undefined;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

function sanitizeContactHints(raw: unknown): LinkedInClipContactHints | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const rec = raw as Record<string, unknown>;
  const email = typeof rec.email === 'string' ? rec.email.trim().slice(0, 160) : '';
  const phone = typeof rec.phone === 'string' ? rec.phone.trim().slice(0, 64) : '';
  const website = sanitizeHttpUrl(rec.website);
  const githubUrl = sanitizeHttpUrl(rec.githubUrl);
  const links: LinkedInClipContactLink[] = [];
  if (Array.isArray(rec.links)) {
    for (const entry of rec.links.slice(0, 8)) {
      if (!entry || typeof entry !== 'object') continue;
      const item = entry as Record<string, unknown>;
      const url = sanitizeHttpUrl(item.url);
      if (!url) continue;
      const label = typeof item.label === 'string' && item.label.trim()
        ? item.label.trim().slice(0, 60)
        : 'Link';
      links.push({ label, url });
    }
  }
  const out: LinkedInClipContactHints = {
    ...(email && email.includes('@') ? { email } : {}),
    ...(phone ? { phone } : {}),
    ...(website ? { website } : {}),
    ...(githubUrl ? { githubUrl } : {}),
    ...(links.length > 0 ? { links } : {}),
  };
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeHeroHints(raw: unknown): LinkedInClipHeroHints | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const rec = raw as Record<string, unknown>;
  const fullName = typeof rec.fullName === 'string' ? rec.fullName.trim().slice(0, 120) : '';
  const headline = typeof rec.headline === 'string' ? rec.headline.trim().slice(0, 220) : '';
  const location = typeof rec.location === 'string' ? rec.location.trim().slice(0, 160) : '';
  const out: LinkedInClipHeroHints = {
    ...(fullName ? { fullName } : {}),
    ...(headline ? { headline } : {}),
    ...(location ? { location } : {}),
  };
  return Object.keys(out).length > 0 ? out : undefined;
}

/**
 * Validates that a window.postMessage origin is either AtelierCV itself (extension injection)
 * or an authentic HTTPS LinkedIn origin.
 */
export function isAllowedClipOrigin(origin: string, appOrigin: string): boolean {
  if (!origin) return false;
  if (appOrigin && origin === appOrigin) return true;
  try {
    const parsed = new URL(origin);
    return parsed.protocol === 'https:' && LINKEDIN_HOST_RE.test(parsed.hostname);
  } catch {
    return false;
  }
}

export function isValidLinkedInProfileUrl(raw: string): boolean {
  const trimmed = raw.trim();
  return Boolean(trimmed) && LINKEDIN_PROFILE_URL_RE.test(trimmed);
}

/**
 * Validates incoming window.postMessage data before sending anything to AtelierCV APIs.
 */
export function parseClipperPayload(data: unknown): LinkedInClipPayload | null {
  if (!data || typeof data !== 'object') return null;
  const record = data as Record<string, unknown>;
  if (record.type !== CLIP_PAYLOAD_TYPE || typeof record.text !== 'string') {
    return null;
  }
  const text = record.text.trim().slice(0, MAX_CLIP_TEXT_CHARS);
  if (text.length < 20) return null;

  const rawSource = typeof record.sourceUrl === 'string' ? record.sourceUrl.trim() : '';
  const rawPhoto = typeof record.photoDataUrl === 'string' ? record.photoDataUrl.trim() : '';
  const validPhoto =
    rawPhoto.startsWith('data:image/') &&
    rawPhoto.length <= MAX_CLIP_PHOTO_DATA_URL_CHARS &&
    isAllowedPhotoDataUrl(rawPhoto)
      ? rawPhoto
      : undefined;
  const contactHints = sanitizeContactHints(record.contactHints);
  const heroHints = sanitizeHeroHints(record.heroHints);

  return {
    text,
    ...(isValidLinkedInProfileUrl(rawSource) ? { sourceUrl: rawSource } : {}),
    ...(validPhoto ? { photoDataUrl: validPhoto } : {}),
    ...(contactHints ? { contactHints } : {}),
    ...(heroHints ? { heroHints } : {}),
  };
}

/**
 * Builds a zero-install javascript: bookmarklet bound to the current AtelierCV origin.
 */
export function buildLinkedInBookmarkletHref(appOrigin: string): string {
  const parsedOrigin = new URL(appOrigin.trim());
  if (parsedOrigin.protocol !== 'http:' && parsedOrigin.protocol !== 'https:') {
    throw new Error('AtelierCV bookmarklet origin must use http:// or https://.');
  }
  const targetOrigin = parsedOrigin.origin;
  const script = `(function(){var o=${JSON.stringify(targetOrigin)};function note(m){var b=document.createElement('div');b.textContent=m;b.style.cssText='position:fixed;bottom:20px;right:20px;z-index:2147483647;background:#1B4332;color:#fff;padding:12px 16px;border-radius:10px;font:600 13px/1.4 system-ui,sans-serif;box-shadow:0 10px 28px rgba(0,0,0,.28)';document.body.appendChild(b);setTimeout(function(){b.remove();},5000);}if(!/(?:^|\\.)linkedin\\.com$/i.test(location.hostname)){note('Open a LinkedIn profile page first, then click again.');return;}var root=document.querySelector('main')||document.body;var raw=(document.title?document.title.replace(/\\s*\\|\\s*LinkedIn.*$/i,'')+'\\n':'')+(root.innerText||'');var text=raw.trim().slice(0,55000);if(text.length<40){note('Could not read profile text. Scroll down once and retry.');return;}var w=window.open(o+'/profile?${LINKEDIN_CLIP_QUERY_PARAM}=1','_blank');if(!w){if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){note('Popup blocked — profile copied to clipboard! Paste in AtelierCV.');},function(){note('Allow popups for LinkedIn or use the Chrome extension.');});}else{note('Allow popups for LinkedIn to send directly to AtelierCV.');}return;}var sent=false;function onMsg(e){if(e.origin!==o||e.source!==w||!e.data||e.data.type!=='${CLIP_READY_TYPE}'||sent)return;sent=true;w.postMessage({type:'${CLIP_PAYLOAD_TYPE}',text:text,sourceUrl:location.href},o);window.removeEventListener('message',onMsg);note('Sent profile to AtelierCV.');}window.addEventListener('message',onMsg);setTimeout(function(){window.removeEventListener('message',onMsg);},25000);})();`;
  return `javascript:${script}`;
}
