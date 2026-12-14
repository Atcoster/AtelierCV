import type {
  CustomCoverLetterLayoutStyle,
  CVDesignConfig,
} from '@/types';

export interface CoverLetterLayoutPreset {
  blueprint: CVDesignConfig['layout']['blueprint'];
  columns: 1 | 2;
  columnWidth: { mainPercent: number; sidebarPercent: number };
  sidebarPosition: CVDesignConfig['layout']['sidebarPosition'];
  sidebarStyle: CVDesignConfig['layout']['sidebarStyle'];
  headerStyle: CVDesignConfig['layout']['headerStyle'];
  headerPosition: CVDesignConfig['layout']['headerPosition'];
  dividerStyle: CVDesignConfig['icons']['dividerStyle'];
  showContactIcons: boolean;
  iconStyle: CVDesignConfig['icons']['style'];
}

export const COVER_LETTER_LAYOUT_MAP: Record<
  CustomCoverLetterLayoutStyle,
  CoverLetterLayoutPreset
> = {
  editorial: {
    blueprint: 'single-column',
    columns: 1,
    columnWidth: { mainPercent: 100, sidebarPercent: 0 },
    sidebarPosition: 'none',
    sidebarStyle: 'clean',
    headerStyle: 'masthead-rule',
    headerPosition: 'centered-editorial',
    dividerStyle: 'double-rule',
    showContactIcons: false,
    iconStyle: 'none',
  },
  executive: {
    blueprint: 'single-column',
    columns: 1,
    columnWidth: { mainPercent: 100, sidebarPercent: 0 },
    sidebarPosition: 'none',
    sidebarStyle: 'clean',
    headerStyle: 'ribbon-accent',
    headerPosition: 'top-full',
    dividerStyle: 'hairline',
    showContactIcons: true,
    iconStyle: 'minimal',
  },
  'modern-split': {
    blueprint: 'single-column',
    columns: 1,
    columnWidth: { mainPercent: 100, sidebarPercent: 0 },
    sidebarPosition: 'none',
    sidebarStyle: 'clean',
    headerStyle: 'left-stripe',
    headerPosition: 'top-full',
    dividerStyle: 'hairline',
    showContactIcons: true,
    iconStyle: 'minimal',
  },
  minimal: {
    blueprint: 'minimal-letterpress',
    columns: 1,
    columnWidth: { mainPercent: 100, sidebarPercent: 0 },
    sidebarPosition: 'none',
    sidebarStyle: 'clean',
    headerStyle: 'masthead-rule',
    headerPosition: 'top-full',
    dividerStyle: 'clean-space',
    showContactIcons: false,
    iconStyle: 'none',
  },
  'bold-header': {
    blueprint: 'single-column',
    columns: 1,
    columnWidth: { mainPercent: 100, sidebarPercent: 0 },
    sidebarPosition: 'none',
    sidebarStyle: 'clean',
    headerStyle: 'full-bleed-banner',
    headerPosition: 'top-full',
    dividerStyle: 'hairline',
    showContactIcons: true,
    iconStyle: 'minimal',
  },
  'left-sidebar': {
    blueprint: 'two-column-left',
    columns: 2,
    columnWidth: { mainPercent: 71, sidebarPercent: 29 },
    sidebarPosition: 'left',
    sidebarStyle: 'full-bleed-dark',
    headerStyle: 'masthead-rule',
    headerPosition: 'sidebar-top',
    dividerStyle: 'hairline',
    showContactIcons: true,
    iconStyle: 'minimal',
  },
  'monogram-frame': {
    blueprint: 'single-column',
    columns: 1,
    columnWidth: { mainPercent: 100, sidebarPercent: 0 },
    sidebarPosition: 'none',
    sidebarStyle: 'clean',
    headerStyle: 'monogram-badge',
    headerPosition: 'top-full',
    dividerStyle: 'double-rule',
    showContactIcons: true,
    iconStyle: 'minimal',
  },
  'ribbon-accent': {
    blueprint: 'single-column',
    columns: 1,
    columnWidth: { mainPercent: 100, sidebarPercent: 0 },
    sidebarPosition: 'none',
    sidebarStyle: 'clean',
    headerStyle: 'two-tone-banner',
    headerPosition: 'top-split',
    dividerStyle: 'accent-bar',
    showContactIcons: true,
    iconStyle: 'minimal',
  },
};
