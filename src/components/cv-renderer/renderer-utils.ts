export {
  buildDarkSidebarColors,
  buildTonalPalette,
  contrastInkForBg,
  hexToRgba,
  isDarkHexColor,
} from './core/color-utils';
export {
  collectContacts,
  languageProficiencyToDots,
  languageProficiencyToPercent,
  resolveVisibility,
  type ContactEntry,
} from './core/contact-and-proficiency';
export {
  displayUrl,
  formatCvDate,
  formatDateRange,
  getInitials,
  getPhotoFrameDimensions,
  getPhotoImageStyle,
  MM_TO_PX,
  mmToPx,
  resolvePhotoSource,
  resolveSafeHref,
} from './core/format-and-photo';
export {
  MODULAR_PERSONALITY_SECTIONS,
  MODULAR_SIDEBAR_DEFAULT_SECTIONS,
  normalizeSectionOrder,
  partitionSectionsForLayout,
  resolveEffectiveVariant,
  SIDEBAR_PREFERRED_SECTIONS,
} from './core/layout-partition';
export {
  buildSectionHeadingStyle,
  formatSourceBadgeText,
  getCvMicroLabels,
  sectionHasContent,
} from './core/section-meta';
