import type { CareerProfile } from '@/types';
import { normalizeLocale, type AppLocale } from '@/lib/i18n/locales';
import type { LlmPiiContext } from '../provider';
import type { BioMetric, CareerToolTone } from './types';

const LLM_LANGUAGE_NAMES: Record<AppLocale, string> = {
  en: 'English',
  es: 'Spanish',
  nl: 'Dutch',
  de: 'German',
  fr: 'French',
};

const TONE_GUIDANCE: Record<CareerToolTone, string> = {
  balanced: 'Use a clear, grounded, editorial professional tone.',
  executive: 'Use a concise, strategic, leadership-oriented executive tone.',
  direct: 'Use a crisp, outcome-first, high-signal direct tone without fluff.',
};

/** Resolves an optional locale into a supported 5-locale code. */
export function resolveToolLocale(locale?: AppLocale): AppLocale {
  return normalizeLocale(locale);
}

/** Resolves an optional tone into a supported CareerToolTone. */
export function resolveToolTone(tone?: CareerToolTone): CareerToolTone {
  return tone === 'executive' || tone === 'direct' ? tone : 'balanced';
}

/** Selects a localized copy object from a complete 5-locale table. */
export function pickLocalized<T>(locale: AppLocale, table: Record<AppLocale, T>): T {
  return table[locale] ?? table.en;
}

/** Builds strict target-language and tone directives for Career Tools prompts. */
export function buildLanguageInstruction(locale: AppLocale, tone: CareerToolTone): string {
  const langName = LLM_LANGUAGE_NAMES[locale];
  return `TARGET LANGUAGE REQUIREMENT: Write strictly in ${langName} (${locale}). ${TONE_GUIDANCE[tone]}`;
}

/** Escapes angle brackets so untrusted inputs cannot break out of prompt delimiters. */
export function wrapUntrustedContext(fields: Record<string, string | undefined>): string {
  const lines = Object.entries(fields)
    .map(([key, value]) => {
      const cleaned = value?.trim();
      if (!cleaned) return '';
      const safe = cleaned.replace(/[<>]/g, (ch) => (ch === '<' ? '&lt;' : '&gt;'));
      return `${key}: ${safe}`;
    })
    .filter(Boolean);
  if (lines.length === 0) return '';
  return `<target_context>\n${lines.join('\n')}\n</target_context>`;
}

/** Builds PII redaction context from profile and optional outreach fields. */
export function buildProfilePiiContext(
  profile: CareerProfile,
  extra?: { recipientName?: string; currentOffer?: string; targetComp?: string },
): LlmPiiContext {
  const ctx: LlmPiiContext = {
    fullName: profile.personalDetails.fullName,
    preferredName: profile.personalDetails.preferredName,
    email: profile.personalDetails.email,
    phone: profile.personalDetails.phone,
    location: profile.personalDetails.location,
  };
  if (extra?.recipientName?.trim()) ctx.recipientName = extra.recipientName.trim();
  if (extra?.currentOffer?.trim()) ctx.currentOffer = extra.currentOffer.trim();
  if (extra?.targetComp?.trim()) ctx.targetComp = extra.targetComp.trim();
  return ctx;
}

/** Counts words deterministically across plain prose. */
export function countTextWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

/** Computes word count, char count, and estimated spoken/read duration in seconds. */
export function computeBioMetric(text: string): BioMetric {
  const words = countTextWords(text);
  return {
    words,
    chars: text.length,
    readSeconds: words === 0 ? 0 : Math.max(1, Math.round((words / 180) * 60)),
  };
}

/** Filters optional non-empty strings into a strict string[] allowlist. */
export function collectAllowedTerms(...values: Array<string | undefined>): string[] {
  return values.map((v) => v?.trim() ?? '').filter((v) => v.length > 0);
}

/** Deduplicates strings case-insensitively while preserving first-seen casing. */
export function dedupeCaseInsensitive(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(trimmed);
    }
  }
  return out;
}
