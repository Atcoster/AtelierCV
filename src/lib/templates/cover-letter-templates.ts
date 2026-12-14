export {
  COVER_LETTER_ACCENT_SWATCHES,
  COVER_LETTER_LAYOUT_STYLES,
  SAFE_HEX_COLOR_REGEX,
  sanitizeHexColor,
  type CoverLetterAccentSwatch,
  type CoverLetterTemplate,
} from './cover-letters/types';
export { BUILT_IN_COVER_LETTER_TEMPLATES } from './cover-letters/built-in';
export {
  ALLOWED_COVER_LETTER_FONTS,
  parseFontPairing,
  sanitizeFontPairing,
} from './cover-letters/fonts';
export {
  customToCoverLetterTemplate,
  getLocalizedCoverLetterLayoutLabel,
  getLocalizedCoverLetterTemplate,
  getLocalizedCoverLetterToneLabel,
  resolveCoverLetterTemplate,
} from './cover-letters/localization';
export { buildSampleCoverLetterForTemplate } from './cover-letters/sample-builder';
export {
  buildDesignConfigForCoverLetterTemplate,
  buildMatchedCvCoverLetterDesign,
} from './cover-letters/design-config';
