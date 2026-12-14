export type HeaderVariantStyle =
  | 'masthead-rule'
  | 'full-bleed-banner'
  | 'two-tone-banner'
  | 'full-width-band'
  | 'left-stripe'
  | 'monogram-badge'
  | 'boxed-border'
  | 'split-contact-bar'
  | 'ribbon-accent';

export type DividerVariantStyle =
  | 'hairline'
  | 'double-rule'
  | 'accent-pip'
  | 'accent-bar'
  | 'clean-space';

export type SkillVariantStyle =
  | 'inline-comma'
  | 'subtle-pills'
  | 'competence-bars'
  | 'dot-meter'
  | 'compact-grid'
  | 'knob-slider';

export type LanguageVariantStyle =
  | 'inline'
  | 'bars'
  | 'dots'
  | 'rings'
  | 'pills';

export type DateVariantStyle =
  | 'right-aligned-mono'
  | 'left-gutter-column'
  | 'inline-muted';

export type BulletVariantStyle = 'disc' | 'dash' | 'square' | 'chevron' | 'check';

export type SidebarVariantStyle =
  | 'clean'
  | 'tinted'
  | 'full-bleed-dark'
  | 'full-bleed-tinted';

export type IconVariantStyle = 'none' | 'minimal' | 'filled-badge' | 'solid-accent';

export interface TemplateVariantStyle {
  headerStyle: HeaderVariantStyle;
  dividerStyle: DividerVariantStyle;
  skillStyle: SkillVariantStyle;
  languageStyle?: LanguageVariantStyle;
  dateStyle: DateVariantStyle;
  bulletStyle: BulletVariantStyle;
  sidebarTinted: boolean;
  timelineRail: boolean;
  sidebarStyle?: SidebarVariantStyle;
  iconStyle?: IconVariantStyle;
  showContactIcons?: boolean;
  showSectionIcons?: boolean;
}

export interface ResolvedTemplateVariantStyle extends TemplateVariantStyle {
  languageStyle: LanguageVariantStyle;
  sidebarStyle: SidebarVariantStyle;
  iconStyle: IconVariantStyle;
  showContactIcons: boolean;
  showSectionIcons: boolean;
}

export const DEFAULT_VARIANT_STYLE: ResolvedTemplateVariantStyle = {
  headerStyle: 'masthead-rule',
  dividerStyle: 'hairline',
  skillStyle: 'inline-comma',
  languageStyle: 'inline',
  dateStyle: 'right-aligned-mono',
  bulletStyle: 'disc',
  sidebarTinted: false,
  timelineRail: false,
  sidebarStyle: 'clean',
  iconStyle: 'none',
  showContactIcons: false,
  showSectionIcons: false,
};
