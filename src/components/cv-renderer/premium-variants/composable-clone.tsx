import type { CVColorConfig, CVCustomSection } from '@/types';
import { PremiumCustomSectionBody, PremiumSectionBody, renderTitleForSection } from '../premium-parts';
import { isDarkHexColor, sectionHasContent } from '../renderer-utils';
import { PremiumWrappedSection } from './contact-block';
import { ComposableCloneHeader } from './composable-clone-header';
import {
  ComposableEducationList,
  ComposableExperienceList,
  ComposableInterestsBoxGrid,
  ComposableLanguagesGrid,
  ComposableReferenceCards,
  ComposableSectionBar,
} from './composable-clone-sections';
import type { PremiumVariantContext, PremiumVariantProps } from './types';

function ComposableSectionContent({
  ctx,
  sectionKey,
  secColors,
  isSidebar,
}: {
  ctx: PremiumVariantContext;
  sectionKey: string;
  secColors: CVColorConfig;
  isSidebar: boolean;
}) {
  const spec = ctx.design.cloneLayout;
  switch (sectionKey) {
    case 'workExperience':
    case 'projects':
      return <ComposableExperienceList ctx={ctx} secColors={secColors} kind={sectionKey} />;
    case 'education':
      return <ComposableEducationList ctx={ctx} secColors={secColors} isSidebar={isSidebar} />;
    case 'languages':
      return spec?.languageBoxGrid !== false ? (
        <ComposableLanguagesGrid ctx={ctx} secColors={secColors} isSidebar={isSidebar} />
      ) : (
        <PremiumSectionBody sectionKey={sectionKey} profile={ctx.profile} design={ctx.design} variant={ctx.variant} colors={secColors} isSidebar={isSidebar} isPrint={ctx.isPrint} isInteractive={ctx.isInteractive} />
      );
    case 'interests':
      return spec?.hobbyGrid2x2 !== false ? (
        <ComposableInterestsBoxGrid ctx={ctx} secColors={secColors} isSidebar={isSidebar} />
      ) : (
        <PremiumSectionBody sectionKey={sectionKey} profile={ctx.profile} design={ctx.design} variant={ctx.variant} colors={secColors} isSidebar={isSidebar} isPrint={ctx.isPrint} isInteractive={ctx.isInteractive} />
      );
    case 'recommendations':
      return spec?.referenceCards !== false ? (
        <ComposableReferenceCards ctx={ctx} accentColor={ctx.design.colors.accent} />
      ) : (
        <PremiumSectionBody sectionKey={sectionKey} profile={ctx.profile} design={ctx.design} variant={ctx.variant} colors={secColors} isSidebar={isSidebar} isPrint={ctx.isPrint} isInteractive={ctx.isInteractive} />
      );
    default:
      return <PremiumSectionBody sectionKey={sectionKey} profile={ctx.profile} design={ctx.design} variant={ctx.variant} colors={secColors} isSidebar={isSidebar} isPrint={ctx.isPrint} isInteractive={ctx.isInteractive} />;
  }
}

function ComposableColumnList({
  ctx,
  keys,
  customSections,
  secColors,
  barBg,
  isSidebar,
}: {
  ctx: PremiumVariantContext;
  keys: string[];
  customSections: CVCustomSection[];
  secColors: CVColorConfig;
  barBg: string;
  isSidebar: boolean;
}) {
  const fontSizePt = ctx.design.typography.fontSizePt;
  return (
    <>
      {keys.map((key) => {
        const title = renderTitleForSection(key, ctx.docLocale);
        return (
          <PremiumWrappedSection key={key} ctx={ctx} sectionKey={key} label={title}>
            <ComposableSectionBar title={title} sectionKey={key} barBg={barBg} headingFamily={ctx.headingFamily} fontSizePt={fontSizePt} />
            <ComposableSectionContent ctx={ctx} sectionKey={key} secColors={secColors} isSidebar={isSidebar} />
          </PremiumWrappedSection>
        );
      })}
      {customSections.map((sec) => (
        <PremiumWrappedSection key={`custom:${sec.id}`} ctx={ctx} sectionKey={`custom:${sec.id}`} label={sec.title}>
          <ComposableSectionBar title={sec.title} sectionKey={sec.id} barBg={barBg} headingFamily={ctx.headingFamily} fontSizePt={fontSizePt} />
          <PremiumCustomSectionBody section={sec} design={ctx.design} variant={ctx.variant} colors={secColors} />
        </PremiumWrappedSection>
      ))}
    </>
  );
}

export function ComposableCloneVariant({ ctx }: PremiumVariantProps) {
  const { design, profile, isContinuationPage, sidebarPercent, mainPercent } = ctx;
  const { layout, colors, cloneLayout } = design;
  const hidden = new Set(design.hiddenSections);
  const darkRail = cloneLayout?.sidebarDark !== false;
  const railBg = darkRail ? colors.primary : colors.surface;
  const railColors = darkRail && isDarkHexColor(railBg) ? ctx.darkRailColors : colors;
  const sidebarLeft = cloneLayout?.sidebarSide === 'left';

  const showTopSummary = !hidden.has('summary') && sectionHasContent(profile, 'summary');
  const showTopSkills = (cloneLayout?.topBannerIncludesSkills !== false) && !hidden.has('skills') && sectionHasContent(profile, 'skills');
  const topConsumed = new Set<string>(['summary', ...(showTopSkills ? ['skills'] : [])]);
  const mainKeys = ctx.mainKeys.filter((k) => !topConsumed.has(k));
  const sidebarKeys = ctx.sidebarKeys.filter((k) => !topConsumed.has(k));
  const showBottomCorner = !isContinuationPage && cloneLayout?.bottomCornerWatermark !== false;

  const mainNode = (
    <div
      style={{
        position: 'relative',
        backgroundColor: isContinuationPage ? 'transparent' : colors.background,
        color: colors.body,
        padding: `16px ${sidebarLeft ? ctx.marginRightPx : 20}px ${ctx.marginBottomPx}px ${sidebarLeft ? 20 : ctx.marginLeftPx}px`,
        display: 'flex',
        flexDirection: 'column',
        gap: `${layout.sectionSpacingPx}px`,
        minWidth: 0,
        overflow: 'hidden',
      }}
    >
      {showBottomCorner && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            bottom: 0,
            ...(sidebarLeft ? { right: 0 } : { left: 0 }),
            width: '150px',
            height: '130px',
            backgroundColor: '#EEF1F4',
            clipPath: sidebarLeft ? 'polygon(100% 28%, 100% 100%, 28% 100%)' : 'polygon(0 28%, 72% 100%, 0 100%)',
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />
      )}
      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', gap: `${layout.sectionSpacingPx}px` }}>
        <ComposableColumnList ctx={ctx} keys={mainKeys} customSections={ctx.customMain} secColors={colors} barBg={colors.primary} isSidebar={false} />
      </div>
    </div>
  );

  const railNode = cloneLayout?.sidebarSide === 'none' ? null : (
    <aside
      style={{
        backgroundColor: isContinuationPage ? 'transparent' : railBg,
        color: railColors.body,
        padding: `16px ${sidebarLeft ? 18 : ctx.marginRightPx}px ${ctx.marginBottomPx}px ${sidebarLeft ? ctx.marginLeftPx : 18}px`,
        display: 'flex',
        flexDirection: 'column',
        gap: `${layout.sectionSpacingPx}px`,
        minWidth: 0,
      }}
    >
      <ComposableColumnList ctx={ctx} keys={sidebarKeys} customSections={ctx.customSidebar} secColors={railColors} barBg={colors.accent} isSidebar />
    </aside>
  );

  const gridTemplateColumns =
    cloneLayout?.sidebarSide === 'none'
      ? '1fr'
      : sidebarLeft
        ? `${sidebarPercent}fr ${mainPercent}fr`
        : `${mainPercent}fr ${sidebarPercent}fr`;

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      {!isContinuationPage && <ComposableCloneHeader ctx={ctx} showSummary={showTopSummary} showSkills={showTopSkills} />}
      <div style={{ flex: 1, display: 'grid', gridTemplateColumns }}>
        {sidebarLeft ? (
          <>
            {railNode}
            {mainNode}
          </>
        ) : (
          <>
            {mainNode}
            {railNode}
          </>
        )}
      </div>
    </div>
  );
}
