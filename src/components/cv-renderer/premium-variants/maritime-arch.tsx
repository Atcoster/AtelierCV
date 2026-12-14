import type { CVColorConfig, CVCustomSection } from '@/types';
import { PremiumCustomSectionBody, PremiumSectionBody, renderTitleForSection } from '../premium-parts';
import { isDarkHexColor, sectionHasContent } from '../renderer-utils';
import { PremiumWrappedSection } from './contact-block';
import { MaritimeHeaderZone, MaritimeMidBand, MaritimeSectionHeading } from './maritime-arch-parts';
import {
  MaritimeCertificationsList,
  MaritimeEducationList,
  MaritimeExperienceList,
  MaritimeInterestsRings,
  MaritimeLanguagesRings,
  MaritimeReferencesList,
} from './maritime-arch-sections';
import type { PremiumVariantContext, PremiumVariantProps } from './types';

function MaritimeSectionContent({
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
  switch (sectionKey) {
    case 'education':
      return <MaritimeEducationList ctx={ctx} secColors={secColors} />;
    case 'recommendations':
      return <MaritimeReferencesList ctx={ctx} secColors={secColors} />;
    case 'certifications':
      return <MaritimeCertificationsList ctx={ctx} secColors={secColors} />;
    case 'languages':
      return <MaritimeLanguagesRings ctx={ctx} secColors={secColors} isSidebar={isSidebar} />;
    case 'workExperience':
    case 'projects':
      return <MaritimeExperienceList ctx={ctx} secColors={secColors} kind={sectionKey} />;
    case 'interests':
      return <MaritimeInterestsRings ctx={ctx} secColors={secColors} />;
    default:
      return (
        <PremiumSectionBody
          sectionKey={sectionKey}
          profile={ctx.profile}
          design={ctx.design}
          variant={ctx.variant}
          colors={secColors}
          isSidebar={isSidebar}
          isPrint={ctx.isPrint}
          isInteractive={ctx.isInteractive}
        />
      );
  }
}

function MaritimeColumnSections({
  ctx,
  keys,
  customSections,
  secColors,
  isSidebar,
  inverse,
}: {
  ctx: PremiumVariantContext;
  keys: string[];
  customSections: CVCustomSection[];
  secColors: CVColorConfig;
  isSidebar: boolean;
  inverse: boolean;
}) {
  const { typography } = ctx.design;
  return (
    <>
      {keys.map((key) => {
        const title = renderTitleForSection(key, ctx.docLocale);
        return (
          <PremiumWrappedSection key={key} ctx={ctx} sectionKey={key} label={title}>
            <MaritimeSectionHeading title={title} headingFamily={ctx.headingFamily} fontSizePt={typography.fontSizePt} colors={secColors} inverse={inverse} />
            <MaritimeSectionContent ctx={ctx} sectionKey={key} secColors={secColors} isSidebar={isSidebar} />
          </PremiumWrappedSection>
        );
      })}
      {customSections.map((sec) => (
        <PremiumWrappedSection key={`custom:${sec.id}`} ctx={ctx} sectionKey={`custom:${sec.id}`} label={sec.title}>
          <MaritimeSectionHeading title={sec.title} headingFamily={ctx.headingFamily} fontSizePt={typography.fontSizePt} colors={secColors} inverse={inverse} />
          <PremiumCustomSectionBody section={sec} design={ctx.design} variant={ctx.variant} colors={secColors} />
        </PremiumWrappedSection>
      ))}
    </>
  );
}

export function MaritimeArchVariant({ ctx }: PremiumVariantProps) {
  const { design, profile, isContinuationPage, sidebarPercent, mainPercent } = ctx;
  const { layout, colors } = design;
  const hidden = new Set(design.hiddenSections);
  const overrides = design.sectionPlacementOverrides ?? {};
  const darkInverse = isDarkHexColor(colors.primary);
  const railColors = darkInverse ? ctx.darkRailColors : colors;

  const showTopSummary = !hidden.has('summary') && sectionHasContent(profile, 'summary');
  const showTopPhilosophy = !hidden.has('lifePhilosophy') && sectionHasContent(profile, 'lifePhilosophy');
  const showMidSkills = !hidden.has('skills') && sectionHasContent(profile, 'skills') && overrides.skills !== 'sidebar';

  const topConsumed = new Set<string>(['summary', 'lifePhilosophy', ...(showMidSkills ? ['skills'] : [])]);
  const moveInterestsToMain = ctx.sidebarKeys.includes('interests') && overrides.interests !== 'sidebar';
  const lowerSidebarKeys = ctx.sidebarKeys.filter((k) => !topConsumed.has(k) && !(moveInterestsToMain && k === 'interests'));
  const baseMainKeys = ctx.mainKeys.filter((k) => !topConsumed.has(k));
  const lowerMainKeys = moveInterestsToMain ? [...baseMainKeys, 'interests'] : baseMainKeys;

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <MaritimeHeaderZone ctx={ctx} showSummary={showTopSummary} showPhilosophy={showTopPhilosophy} />
      <MaritimeMidBand ctx={ctx} showSkillsCard={showMidSkills} />

      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: `${sidebarPercent}fr ${mainPercent}fr` }}>
        <aside
          style={{
            backgroundColor: isContinuationPage ? 'transparent' : colors.primary,
            color: railColors.body,
            padding: `18px 18px ${ctx.marginBottomPx}px ${ctx.marginLeftPx}px`,
            display: 'flex',
            flexDirection: 'column',
            gap: `${layout.sectionSpacingPx}px`,
            minWidth: 0,
          }}
        >
          <MaritimeColumnSections ctx={ctx} keys={lowerSidebarKeys} customSections={ctx.customSidebar} secColors={railColors} isSidebar inverse={darkInverse} />
        </aside>

        <div
          style={{
            backgroundColor: isContinuationPage ? 'transparent' : colors.background,
            color: colors.body,
            padding: `18px ${ctx.marginRightPx}px ${ctx.marginBottomPx}px 20px`,
            display: 'flex',
            flexDirection: 'column',
            gap: `${layout.sectionSpacingPx}px`,
            minWidth: 0,
          }}
        >
          <MaritimeColumnSections ctx={ctx} keys={lowerMainKeys} customSections={ctx.customMain} secColors={colors} isSidebar={false} inverse={false} />
        </div>
      </div>
    </div>
  );
}
