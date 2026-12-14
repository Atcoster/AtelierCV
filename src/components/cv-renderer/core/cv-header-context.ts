import type { CareerProfile, CVColorConfig, CVDesignConfig } from '@/types';
import { resolveCvFontFamily } from '@/lib/fonts';
import { getLocalizedCvDocumentLabels } from '@/lib/i18n/cv-labels';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { hexToRgba } from './color-utils';
import { collectContacts, resolveVisibility } from './contact-and-proficiency';
import { computeHeaderStyleMeta } from './cv-header-media';
import { buildHeaderInteractiveProps } from './cv-header-parts';
import { formatSourceBadgeText } from './section-meta';

export function resolveHeaderRenderContext({
  profile,
  design,
  variant,
  isPrint,
  isSidebarHeader,
  colorOverride,
  fullBleedPadding,
  onSelectSection,
  selectedSection,
}: {
  profile: CareerProfile;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  isPrint: boolean;
  isSidebarHeader: boolean;
  colorOverride?: CVColorConfig;
  fullBleedPadding?: { top: number; right: number; left: number };
  onSelectSection?: (sectionKey: string) => void;
  selectedSection?: string | null;
}) {
  const { personalDetails, headline } = profile;
  const { typography, photoSettings } = design;
  const colors = colorOverride ?? design.colors;
  const visibility = resolveVisibility(design);
  const headingFamily = resolveCvFontFamily(typography.headingFont);
  const monoFamily = resolveCvFontFamily(typography.monoFont);
  const contacts = collectContacts(profile, visibility);
  const docLocale = design.documentLocale ?? 'en';
  const docLabels = getLocalizedCvDocumentLabels(docLocale);
  const fullName = personalDetails.fullName.trim() || docLabels.yourName;
  const showPhoto =
    photoSettings.enabled && photoSettings.frame !== 'none' && !design.atsFriendlyMode;
  const sourceBadge =
    design.showSourceBadges && !isPrint
      ? formatSourceBadgeText(personalDetails.sourceRefs, docLocale)
      : null;

  const isInteractive = !isPrint && Boolean(onSelectSection);
  const interactiveProps = buildHeaderInteractiveProps(
    isPrint,
    docLabels.micro.editHeaderAria,
    onSelectSection,
  );
  const meta = computeHeaderStyleMeta({
    design,
    variant,
    colors,
    isSidebarHeader,
    showPhoto,
    showDecorations: visibility.showDecorations,
    isInteractive,
    isSelected: !isPrint && selectedSection === 'personalDetails',
    fullBleedPadding,
  });

  const showIcons =
    variant.showContactIcons && variant.iconStyle !== 'none' && !design.atsFriendlyMode;
  const iconTint = hexToRgba(colors.accent, 0.12);
  const contactFontSize = `${Math.max(7.8, Math.round(typography.fontSizePt * 0.84 * 10) / 10)}pt`;
  const useSplitRightColumn =
    meta.isSplit && !meta.isSplitContactBar && !showPhoto && contacts.length <= 4;
  const useSplitFullGrid = meta.isSplit && !meta.isSplitContactBar && !useSplitRightColumn;

  return {
    headline,
    typography,
    photoSettings,
    colors,
    visibility,
    headingFamily,
    monoFamily,
    contacts,
    docLabels,
    fullName,
    showPhoto,
    sourceBadge,
    isInteractive,
    interactiveProps,
    meta,
    showIcons,
    iconTint,
    contactFontSize,
    useSplitRightColumn,
    useSplitFullGrid,
  };
}
