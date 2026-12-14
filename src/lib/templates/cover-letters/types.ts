import type {
  CoverLetterTone,
  CustomCoverLetterLayoutStyle,
} from '@/types';

export const SAFE_HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export function sanitizeHexColor(raw?: string | null, fallback = '#1B4332'): string {
  const trimmed = (raw ?? '').trim();
  if (SAFE_HEX_COLOR_REGEX.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  return fallback;
}

export const COVER_LETTER_LAYOUT_STYLES: readonly CustomCoverLetterLayoutStyle[] = [
  'editorial',
  'executive',
  'modern-split',
  'minimal',
  'bold-header',
  'left-sidebar',
  'monogram-frame',
  'ribbon-accent',
] as const;

export interface CoverLetterAccentSwatch {
  id: string;
  hex: string;
  label: string;
}

export const COVER_LETTER_ACCENT_SWATCHES: readonly CoverLetterAccentSwatch[] = [
  { id: 'archival-forest', hex: '#1B4332', label: 'Archival Forest' },
  { id: 'boardroom-slate', hex: '#1E293B', label: 'Boardroom Slate' },
  { id: 'cobalt-steel', hex: '#0F4C81', label: 'Cobalt Steel' },
  { id: 'obsidian-ink', hex: '#18181B', label: 'Obsidian Ink' },
  { id: 'deep-sapphire', hex: '#1D3557', label: 'Deep Sapphire' },
  { id: 'botanical-sage', hex: '#2D5A3D', label: 'Botanical Sage' },
  { id: 'emerald-teal', hex: '#115E59', label: 'Emerald Teal' },
  { id: 'burnt-terracotta', hex: '#7C2D12', label: 'Burnt Terracotta' },
  { id: 'amber-rust', hex: '#9A3412', label: 'Amber Rust' },
  { id: 'diplomatic-burgundy', hex: '#7F1D1D', label: 'Diplomatic Burgundy' },
  { id: 'deep-aubergine', hex: '#4C1D95', label: 'Deep Aubergine' },
  { id: 'olive-moss', hex: '#3F6212', label: 'Olive Moss' },
] as const;

export interface CoverLetterTemplate {
  id: string;
  name: string;
  description: string;
  tone: CoverLetterTone;
  layoutStyle: CustomCoverLetterLayoutStyle;
  accentColor: string;
  fontPairing: string;
  openingGuidance: string;
  bodyGuidance: string;
  closingGuidance: string;
  bestFor: string;
  isCustom?: boolean;
}
