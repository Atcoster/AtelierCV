import type {
  CoverLetterTone,
  CustomCoverLetterLayoutStyle,
  CustomCoverLetterTemplate,
} from '@/types';
import {
  DEFAULT_LOCALE,
  getCachedMessages,
  translateClientMessage,
  type AppLocale,
} from '@/lib/i18n';
import { BUILT_IN_COVER_LETTER_TEMPLATES } from './built-in';
import { sanitizeFontPairing } from './fonts';
import { sanitizeHexColor, type CoverLetterTemplate } from './types';

export function translateOrFallback(
  locale: AppLocale,
  key: string,
  fallback: string,
  params?: Record<string, string | number>,
): string {
  const translated = translateClientMessage(getCachedMessages(locale), key, params);
  return translated === key ? fallback : translated;
}

export function getLocalizedCoverLetterLayoutLabel(
  layoutStyle: CustomCoverLetterLayoutStyle,
  locale: AppLocale = DEFAULT_LOCALE,
): string {
  return translateOrFallback(
    locale,
    `coverLetterTemplates.layoutStyles.${layoutStyle}`,
    layoutStyle,
  );
}

export function getLocalizedCoverLetterToneLabel(
  tone: CoverLetterTone,
  locale: AppLocale = DEFAULT_LOCALE,
): string {
  const keyMap: Record<CoverLetterTone, string> = {
    editorial: 'coverLetters.toneEditorial',
    executive: 'coverLetters.toneExecutive',
    technical: 'coverLetters.toneTechnical',
    'warm-collaborative': 'coverLetters.toneWarm',
    concise: 'coverLetters.toneConcise',
  };
  return translateOrFallback(locale, keyMap[tone], tone);
}

/**
 * Returns a localized copy of a built-in (or custom) cover letter template
 * so template cards, selectors, and previews render in the active UI locale.
 */
export function getLocalizedCoverLetterTemplate(
  template: CoverLetterTemplate,
  locale: AppLocale = DEFAULT_LOCALE,
): CoverLetterTemplate {
  if (template.isCustom) {
    return template;
  }
  const baseKey = `coverLetterTemplates.items.${template.id}`;
  return {
    ...template,
    name: translateOrFallback(locale, `${baseKey}.name`, template.name),
    description: translateOrFallback(
      locale,
      `${baseKey}.description`,
      template.description,
    ),
    bestFor: translateOrFallback(locale, `${baseKey}.bestFor`, template.bestFor),
  };
}

export function customToCoverLetterTemplate(
  custom: CustomCoverLetterTemplate,
  locale: AppLocale = DEFAULT_LOCALE,
): CoverLetterTemplate {
  const defaultDesc = translateOrFallback(
    locale,
    'coverLetterTemplates.customDefaultDescription',
    'Custom AI cover letter template saved locally in your workspace.',
  );
  const customBestFor = custom.samplePrompt
    ? translateOrFallback(
        locale,
        'coverLetterTemplates.customBestForPrefix',
        `Custom: ${custom.samplePrompt.slice(0, 72)}`,
        { prompt: custom.samplePrompt.slice(0, 72) },
      )
    : translateOrFallback(
        locale,
        'coverLetterTemplates.customBestForDefault',
        'Custom locally saved style',
      );
  return {
    id: custom.id,
    name: custom.name,
    description: custom.description || defaultDesc,
    tone: custom.tone,
    layoutStyle: custom.layoutStyle,
    accentColor: sanitizeHexColor(custom.accentColor, '#1B4332'),
    fontPairing: sanitizeFontPairing(custom.fontPairing),
    openingGuidance: custom.openingGuidance,
    bodyGuidance: custom.bodyGuidance,
    closingGuidance: custom.closingGuidance,
    bestFor: customBestFor,
    isCustom: true,
  };
}

export function resolveCoverLetterTemplate(
  templateId?: string | null,
  customTemplates?: CustomCoverLetterTemplate[],
  locale: AppLocale = DEFAULT_LOCALE,
): CoverLetterTemplate {
  const id = (templateId ?? '').trim();
  if (id && customTemplates?.length) {
    const customMatch = customTemplates.find((tpl) => tpl.id === id);
    if (customMatch) {
      return customToCoverLetterTemplate(customMatch, locale);
    }
  }
  if (id) {
    const builtInMatch = BUILT_IN_COVER_LETTER_TEMPLATES.find((tpl) => tpl.id === id);
    if (builtInMatch) {
      return getLocalizedCoverLetterTemplate(builtInMatch, locale);
    }
  }
  return getLocalizedCoverLetterTemplate(BUILT_IN_COVER_LETTER_TEMPLATES[0]!, locale);
}
