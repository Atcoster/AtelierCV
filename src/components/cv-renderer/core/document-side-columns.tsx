import type { CareerProfile, CVDesignConfig } from '@/types';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { CVHeader } from '../cv-header';
import { CustomSectionBlock, CVSectionBlock } from '../cv-sections';
import type { DocumentLayoutConfig } from './document-layout-config';

export interface ColumnSharedProps {
  profile: CareerProfile;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  config: DocumentLayoutConfig;
  isPrint: boolean;
  asPreview: boolean;
  onSelectSection?: (sectionKey: string) => void;
  selectedSection: string | null;
}

export function DocumentSidebar({
  profile,
  design,
  variant,
  config,
  isPrint,
  asPreview,
  onSelectSection,
  selectedSection,
}: ColumnSharedProps) {
  const { colors, layout } = design;
  const {
    sidebarInTopHeader,
    sidebarIsLeft,
    sidebarKeys,
    customSidebar,
    sidebarColorOverride,
    continuousSidebarGradient,
    twoColGridBg,
    isDarkSidebar,
    isFullBleedSidebar,
    sidebarPadding,
  } = config;

  return (
    <aside
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: `${layout.sectionSpacingPx}px`,
        backgroundColor:
          continuousSidebarGradient || twoColGridBg
            ? undefined
            : isDarkSidebar
              ? colors.primary
              : variant.sidebarTinted
                ? colors.surface
                : undefined,
        border:
          !isFullBleedSidebar && variant.sidebarTinted ? `1px solid ${colors.borders}` : undefined,
        borderRadius: !isFullBleedSidebar && variant.sidebarTinted ? '4px' : undefined,
        padding: sidebarPadding,
        borderRight:
          !variant.sidebarTinted && !isFullBleedSidebar && sidebarIsLeft
            ? `1px solid ${colors.dividers}`
            : undefined,
        borderLeft:
          !variant.sidebarTinted && !isFullBleedSidebar && !sidebarIsLeft
            ? `1px solid ${colors.dividers}`
            : undefined,
        minWidth: 0,
      }}
    >
      {sidebarInTopHeader && (
        <CVHeader
          profile={profile}
          design={design}
          variant={variant}
          isPrint={isPrint}
          asPreview={asPreview}
          isSidebarHeader
          colorOverride={sidebarColorOverride}
          onSelectSection={onSelectSection}
          selectedSection={selectedSection}
        />
      )}
      {sidebarKeys.map((key) => (
        <CVSectionBlock
          key={key}
          sectionKey={key}
          profile={profile}
          design={design}
          variant={variant}
          isSidebar
          isPrint={isPrint}
          colorOverride={sidebarColorOverride}
          onSelectSection={onSelectSection}
          selectedSection={selectedSection}
        />
      ))}
      {customSidebar.map((sec) => (
        <CustomSectionBlock
          key={sec.id}
          section={sec}
          design={design}
          variant={variant}
          isSidebar
          isPrint={isPrint}
          colorOverride={sidebarColorOverride}
          onSelectSection={onSelectSection}
          selectedSection={selectedSection}
        />
      ))}
    </aside>
  );
}

export function DocumentMainColumn({
  profile,
  design,
  variant,
  config,
  isPrint,
  onSelectSection,
  selectedSection,
}: ColumnSharedProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: `${design.layout.sectionSpacingPx}px`,
        padding: config.mainPadding,
        minWidth: 0,
      }}
    >
      {config.mainKeys.map((key) => (
        <CVSectionBlock
          key={key}
          sectionKey={key}
          profile={profile}
          design={design}
          variant={variant}
          isSidebar={false}
          isPrint={isPrint}
          onSelectSection={onSelectSection}
          selectedSection={selectedSection}
        />
      ))}
      {config.customMain.map((sec) => (
        <CustomSectionBlock
          key={sec.id}
          section={sec}
          design={design}
          variant={variant}
          isSidebar={false}
          isPrint={isPrint}
          onSelectSection={onSelectSection}
          selectedSection={selectedSection}
        />
      ))}
    </div>
  );
}
