import {
  DEFAULT_VARIANT_STYLE,
  type ResolvedTemplateVariantStyle,
  type TemplateVariantStyle,
} from './variants/types';
import { CLASSIC_VARIANT_STYLES } from './variants/classic';
import { SIGNATURE_PREMIUM_VARIANT_STYLES } from './variants/signature-premium';
import { REFINED_PREMIUM_VARIANT_STYLES } from './variants/refined-premium';
import { MUSEUM_EDITIONS_A_VARIANT_STYLES } from './variants/museum-editions-a';
import { MUSEUM_EDITIONS_B_VARIANT_STYLES } from './variants/museum-editions-b';

export {
  DEFAULT_VARIANT_STYLE,
  type BulletVariantStyle,
  type DateVariantStyle,
  type DividerVariantStyle,
  type HeaderVariantStyle,
  type IconVariantStyle,
  type LanguageVariantStyle,
  type ResolvedTemplateVariantStyle,
  type SidebarVariantStyle,
  type SkillVariantStyle,
  type TemplateVariantStyle,
} from './variants/types';

export const TEMPLATE_VARIANT_STYLES: Record<string, TemplateVariantStyle> = {
  ...CLASSIC_VARIANT_STYLES,
  ...SIGNATURE_PREMIUM_VARIANT_STYLES,
  ...REFINED_PREMIUM_VARIANT_STYLES,
  ...MUSEUM_EDITIONS_A_VARIANT_STYLES,
  ...MUSEUM_EDITIONS_B_VARIANT_STYLES,
};

export function getTemplateVariantStyle(templateId: string): ResolvedTemplateVariantStyle {
  const entry = TEMPLATE_VARIANT_STYLES[templateId];
  if (!entry) return DEFAULT_VARIANT_STYLE;
  return {
    ...DEFAULT_VARIANT_STYLE,
    ...entry,
    languageStyle: entry.languageStyle ?? 'inline',
    sidebarStyle:
      entry.sidebarStyle ?? (entry.sidebarTinted ? 'tinted' : 'clean'),
  };
}
