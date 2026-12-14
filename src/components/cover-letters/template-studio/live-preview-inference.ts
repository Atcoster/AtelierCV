import type { CoverLetterTone, CustomCoverLetterLayoutStyle } from '@/types';
import type { PreviewDraft } from './types';

interface LayoutMatchRule {
  pattern: RegExp;
  layoutStyle: CustomCoverLetterLayoutStyle;
  accentColor: string;
  defaultTone: CoverLetterTone;
  fontPairing: string;
  nameKey: string;
}

const LAYOUT_MATCH_RULES: LayoutMatchRule[] = [
  {
    pattern: /\b(sidebar|rail|column|lateral|zijbalk|seitenleiste|colonne|monolith)\b/,
    layoutStyle: 'left-sidebar',
    accentColor: '#115E59',
    defaultTone: 'editorial',
    fontPairing: 'Newsreader + Plus Jakarta Sans',
    nameKey: 'coverLetters.liveDefaultNameSidebar',
  },
  {
    pattern: /\b(monogram|crest|diplomatic|legal|law|formal|prestige|emblem|monograma|monogramm|monogramme)\b/,
    layoutStyle: 'monogram-frame',
    accentColor: '#7F1D1D',
    defaultTone: 'executive',
    fontPairing: 'Playfair Display + Source Sans 3',
    nameKey: 'coverLetters.liveDefaultNameMonogram',
  },
  {
    pattern: /\b(ribbon|atelier|two-tone|band|botanical|amber|cinta|lint|ruban)\b/,
    layoutStyle: 'ribbon-accent',
    accentColor: '#2D5A3D',
    defaultTone: 'warm-collaborative',
    fontPairing: 'Lora + DM Sans',
    nameKey: 'coverLetters.liveDefaultNameRibbon',
  },
  {
    pattern: /\b(startup|founder|short|fast|punchy|concise|minimal|fundador|oprichter|gründer|fondateur|kort|kurz|concis)\b/,
    layoutStyle: 'minimal',
    accentColor: '#0F4C81',
    defaultTone: 'concise',
    fontPairing: 'Inter + DM Sans',
    nameKey: 'coverLetters.liveDefaultNameStartup',
  },
  {
    pattern: /\b(executive|vp|director|board|leadership|ejecutivo|dirección|directie|führung|exécutif)\b/,
    layoutStyle: 'executive',
    accentColor: '#1E293B',
    defaultTone: 'executive',
    fontPairing: 'Libre Baskerville + IBM Plex Sans',
    nameKey: 'coverLetters.liveDefaultNameExecutive',
  },
  {
    pattern: /\b(engineer|tech|builder|developer|data|stripe|modern|ingeniería|ingénierie|technisch)\b/,
    layoutStyle: 'modern-split',
    accentColor: '#0F4C81',
    defaultTone: 'technical',
    fontPairing: 'Space Grotesk + Inter',
    nameKey: 'coverLetters.liveDefaultNameTech',
  },
  {
    pattern: /\b(bold|creative|design|brand|pivot|studio|audaz|markant)\b/,
    layoutStyle: 'bold-header',
    accentColor: '#7C2D12',
    defaultTone: 'editorial',
    fontPairing: 'Playfair Display + DM Sans',
    nameKey: 'coverLetters.liveDefaultNameBold',
  },
  {
    pattern: /\b(warm|referral|friendly|mission|olive|cálid|recomendación|aanbeveling|empfehlung|chaleureux|cooptation)\b/,
    layoutStyle: 'editorial',
    accentColor: '#3F6212',
    defaultTone: 'warm-collaborative',
    fontPairing: 'Lora + Source Sans 3',
    nameKey: 'coverLetters.liveDefaultNameWarm',
  },
];

const ACCENT_COLOR_RULES: Array<{ pattern: RegExp; hex: string }> = [
  { pattern: /\b(navy|blue|cobalt|sapphire|marino|marine|cobalto|kobalt|bleu)\b/, hex: '#0F4C81' },
  { pattern: /\b(terracotta|rust|amber|copper|ámbar|bernstein|ambre)\b/, hex: '#9A3412' },
  { pattern: /\b(burgundy|wine|crimson|burdeos|bordeaux)\b/, hex: '#7F1D1D' },
  { pattern: /\b(teal|cyan|emerald|esmeralda|smaragd|émeraude)\b/, hex: '#115E59' },
  { pattern: /\b(plum|violet|aubergine|ciruela|pruim|pflaume|prune)\b/, hex: '#4C1D95' },
  { pattern: /\b(olive|moss|oliva|olijf|oliv)\b/, hex: '#3F6212' },
  { pattern: /\b(obsidian|black|obsidiana|obsidiaan|obsidienne)\b/, hex: '#18181B' },
  { pattern: /\b(slate|charcoal|monochrome|pizarra|leigrijs|schiefer|ardoise)\b/, hex: '#1E293B' },
  { pattern: /\b(forest|green|sage|verde|groen|grün|vert)\b/, hex: '#1B4332' },
];

/**
 * Infers an instant live preview template draft from the user's natural-language prompt
 * and optional tone override while typing in the AI Template Studio modal.
 */
export function inferLiveMiniPreview(
  prompt: string,
  toneOverride: CoverLetterTone | '',
  t: (key: string, params?: Record<string, string | number>) => string,
): PreviewDraft {
  const lower = prompt.toLowerCase();
  const layoutMatch = LAYOUT_MATCH_RULES.find((rule) => rule.pattern.test(lower));

  const layoutStyle: CustomCoverLetterLayoutStyle = layoutMatch?.layoutStyle ?? 'editorial';
  let accentColor = layoutMatch?.accentColor ?? '#1B4332';
  const tone: CoverLetterTone = toneOverride || layoutMatch?.defaultTone || 'editorial';
  const fontPairing = layoutMatch?.fontPairing ?? 'Newsreader + Plus Jakarta Sans';
  const nameKey = layoutMatch?.nameKey ?? 'coverLetters.liveDefaultNameEditorial';

  const colorMatch = ACCENT_COLOR_RULES.find((rule) => rule.pattern.test(lower));
  if (colorMatch) {
    accentColor = colorMatch.hex;
  }

  return {
    name: t(nameKey),
    description: prompt.trim()
      ? t('coverLetters.liveDescWithPrompt')
      : t('coverLetters.liveDescEmpty'),
    tone,
    layoutStyle,
    accentColor,
    fontPairing,
    openingGuidance: t('coverLetters.liveOpeningGuidance'),
    bodyGuidance: t('coverLetters.liveBodyGuidance'),
    closingGuidance: t('coverLetters.liveClosingGuidance'),
  };
}
