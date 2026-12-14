export const HEADER_POSITION_KEYS = [
  { value: 'top-full', labelKey: 'editor.hdrTopFull' },
  { value: 'top-split', labelKey: 'editor.hdrTopSplit' },
  { value: 'centered-editorial', labelKey: 'editor.hdrCentered' },
  { value: 'sidebar-top', labelKey: 'editor.hdrSidebarTop' },
] as const;

export const HEADER_STYLE_KEYS = [
  { value: 'auto', labelKey: 'editor.styleTemplateDefault' },
  { value: 'masthead-rule', labelKey: 'editor.hdrStyleMasthead' },
  { value: 'full-bleed-banner', labelKey: 'editor.hdrStyleFullBleed' },
  { value: 'two-tone-banner', labelKey: 'editor.hdrStyleTwoTone' },
  { value: 'full-width-band', labelKey: 'editor.hdrStyleColoredBand' },
  { value: 'ribbon-accent', labelKey: 'editor.hdrStyleRibbon' },
  { value: 'left-stripe', labelKey: 'editor.hdrStyleLeftStripe' },
  { value: 'monogram-badge', labelKey: 'editor.hdrStyleMonogram' },
  { value: 'boxed-border', labelKey: 'editor.hdrStyleBoxed' },
  { value: 'split-contact-bar', labelKey: 'editor.hdrStyleSplitBar' },
] as const;

export const SIDEBAR_STYLE_KEYS = [
  { value: 'auto', labelKey: 'editor.styleTemplateDefault' },
  { value: 'clean', labelKey: 'editor.sbStyleClean' },
  { value: 'tinted', labelKey: 'editor.sbStyleTinted' },
  { value: 'full-bleed-dark', labelKey: 'editor.sbStyleFullDark' },
  { value: 'full-bleed-tinted', labelKey: 'editor.sbStyleFullTinted' },
] as const;

export const PAGE_BREAK_KEYS = [
  { value: 'avoid-inside', labelKey: 'editor.pageBreakAvoid' },
  { value: 'auto', labelKey: 'editor.pageBreakAuto' },
  { value: 'manual', labelKey: 'editor.pageBreakManual' },
] as const;

export const SPACING_SLIDERS: Array<{
  key: 'paddingPx' | 'sectionSpacingPx' | 'elementSpacingPx';
  labelKey: string;
  min: number;
  max: number;
  step: number;
}> = [
  { key: 'paddingPx', labelKey: 'editor.innerPadding', min: 0, max: 48, step: 2 },
  { key: 'sectionSpacingPx', labelKey: 'editor.sectionSpacing', min: 6, max: 36, step: 1 },
  { key: 'elementSpacingPx', labelKey: 'editor.itemSpacing', min: 2, max: 20, step: 1 },
];
