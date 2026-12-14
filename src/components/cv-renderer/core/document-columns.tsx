import { CVHeader } from '../cv-header';
import {
  type ColumnSharedProps,
  DocumentMainColumn,
  DocumentSidebar,
} from './document-side-columns';

export function CVDocumentBody({
  isContinuationChild,
  ...shared
}: ColumnSharedProps & { isContinuationChild: boolean }) {
  const { profile, design, variant, config, isPrint, asPreview, onSelectSection, selectedSection } =
    shared;
  const { colors, layout } = design;
  const {
    sidebarInTopHeader,
    isFullBleedSidebar,
    isFullBleedHeader,
    usesEdgeToEdgeCanvas,
    marginTopPx,
    marginLeftPx,
    marginRightPx,
    marginBottomPx,
    renderTwoColumn,
    sidebarIsLeft,
    sidebarPercent,
    mainPercent,
    innerGutterPx,
    twoColGridBg,
  } = config;

  const sidebarNode = renderTwoColumn ? <DocumentSidebar {...shared} /> : null;
  const mainNode = <DocumentMainColumn {...shared} />;

  return (
    <>
      {!sidebarInTopHeader && (
        <div
          style={{
            paddingTop: isFullBleedSidebar && !isFullBleedHeader ? `${marginTopPx}px` : undefined,
            paddingLeft: isFullBleedSidebar && !isFullBleedHeader ? `${marginLeftPx}px` : undefined,
            paddingRight: isFullBleedSidebar && !isFullBleedHeader ? `${marginRightPx}px` : undefined,
            paddingBottom:
              isFullBleedSidebar && !isFullBleedHeader
                ? `${Math.max(14, layout.sectionSpacingPx)}px`
                : undefined,
            backgroundColor:
              isFullBleedSidebar && !isFullBleedHeader ? colors.background : undefined,
            borderBottom:
              isFullBleedSidebar && !isFullBleedHeader && variant.headerStyle !== 'split-contact-bar'
                ? `1px solid ${colors.dividers}`
                : undefined,
            marginBottom: usesEdgeToEdgeCanvas ? '0px' : `${layout.sectionSpacingPx}px`,
          }}
        >
          <CVHeader
            profile={profile}
            design={design}
            variant={variant}
            isPrint={isPrint}
            asPreview={asPreview}
            fullBleedPadding={
              isFullBleedHeader
                ? { top: marginTopPx, right: marginRightPx, left: marginLeftPx }
                : undefined
            }
            onSelectSection={onSelectSection}
            selectedSection={selectedSection}
          />
        </div>
      )}

      {renderTwoColumn ? (
        <div
          style={{
            flex: 1,
            display: 'grid',
            gridTemplateColumns: sidebarIsLeft
              ? `${sidebarPercent}fr ${mainPercent}fr`
              : `${mainPercent}fr ${sidebarPercent}fr`,
            gap: isFullBleedSidebar ? '0px' : `${innerGutterPx}px`,
            alignItems: 'stretch',
            backgroundImage: isContinuationChild ? undefined : twoColGridBg,
            paddingTop:
              isFullBleedHeader && !isFullBleedSidebar
                ? `${Math.max(16, layout.sectionSpacingPx)}px`
                : undefined,
            paddingLeft: isFullBleedHeader && !isFullBleedSidebar ? `${marginLeftPx}px` : undefined,
            paddingRight:
              isFullBleedHeader && !isFullBleedSidebar ? `${marginRightPx}px` : undefined,
            paddingBottom:
              isFullBleedHeader && !isFullBleedSidebar ? `${marginBottomPx}px` : undefined,
          }}
        >
          {sidebarIsLeft ? (
            <>
              {sidebarNode}
              {mainNode}
            </>
          ) : (
            <>
              {mainNode}
              {sidebarNode}
            </>
          )}
        </div>
      ) : (
        <div
          style={{
            flex: 1,
            paddingTop: isFullBleedSidebar && !isFullBleedHeader ? `${marginTopPx}px` : undefined,
          }}
        >
          {mainNode}
        </div>
      )}
    </>
  );
}
