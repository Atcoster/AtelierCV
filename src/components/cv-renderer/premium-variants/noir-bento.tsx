import type * as React from 'react';
import type { CVColorConfig } from '@/types';
import { PremiumPortrait } from '../premium-decorations';
import { getInteractiveProps } from '../premium-parts';
import { contrastInkForBg, isDarkHexColor } from '../renderer-utils';
import { PremiumColumnList } from './column-list';
import { PremiumContactBlock } from './contact-block';
import type { PremiumVariantProps } from './types';

export function NoirBentoVariant({ ctx }: PremiumVariantProps) {
  const {
    profile,
    design,
    isPrint,
    isInteractive,
    docLocale,
    docLabels,
    headingFamily,
    firstPart,
    lastPart,
    headline,
    showPhoto,
    NameTag,
    sidebarPercent,
    mainPercent,
    marginTopPx,
    marginRightPx,
    marginBottomPx,
    marginLeftPx,
    mainKeys,
    sidebarKeys,
    customMain,
    customSidebar,
    onSelectSection,
  } = ctx;
  const { typography, colors } = design;
  const isDarkCanvas = isDarkHexColor(colors.background);
  const cardBg = isDarkCanvas
    ? isDarkHexColor(colors.surface)
      ? colors.surface
      : '#1E242C'
    : colors.surface;
  const cardBorder = isDarkCanvas ? 'rgba(255,255,255,0.08)' : colors.borders;
  const noirColors: CVColorConfig = isDarkCanvas
    ? {
        ...colors,
        surface: cardBg,
        headings: isDarkHexColor(colors.headings) ? '#FFFFFF' : colors.headings,
        body: isDarkHexColor(colors.body) ? '#E2E8F0' : colors.body,
        secondary: isDarkHexColor(colors.secondary) ? '#CBD5E1' : colors.secondary,
        muted: isDarkHexColor(colors.muted) ? '#94A3B8' : colors.muted,
        dividers: 'rgba(255,255,255,0.16)',
      }
    : colors;
  const pillFg = contrastInkForBg(noirColors.accent, '#FFFFFF', '#111827');

  const bentoCardStyle: React.CSSProperties = {
    backgroundColor: cardBg,
    border: `1px solid ${cardBorder}`,
    borderRadius: '10px',
    padding: '12px 14px',
  };
  const wrapBento = (inner: React.ReactNode) => <div style={bentoCardStyle}>{inner}</div>;

  return (
    <div
      style={{
        flex: 1,
        padding: `${marginTopPx}px ${marginRightPx}px ${marginBottomPx}px ${marginLeftPx}px`,
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        color: noirColors.body,
      }}
    >
      <header
        {...getInteractiveProps('personalDetails', docLabels.micro.personalDetailsLabel, isPrint, onSelectSection, docLocale)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          cursor: isInteractive ? 'pointer' : undefined,
        }}
      >
        {showPhoto && (
          <PremiumPortrait
            profile={profile}
            design={design}
            isPrint={isPrint}
            headingFamily={headingFamily}
            defaultSizePx={86}
            borderRadiusOverride="10px"
            innerBgColor={cardBg}
            borderWidthOverride={0}
          />
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <NameTag
            style={{
              fontFamily: headingFamily,
              fontSize: `${Math.round(typography.fontSizePt * typography.headingScale * 1.65 * 10) / 10}pt`,
              textTransform: 'uppercase',
              margin: 0,
              lineHeight: 1.05,
            }}
          >
            <div style={{ fontWeight: 700, color: noirColors.accent }}>{firstPart}</div>
            {lastPart && (
              <div style={{ fontWeight: 400, color: noirColors.headings }}>{lastPart}</div>
            )}
          </NameTag>
          {headline && (
            <p
              style={{
                margin: '4px 0 0 0',
                fontSize: `${Math.max(8, typography.fontSizePt * 0.88)}pt`,
                textTransform: 'uppercase',
                letterSpacing: '0.16em',
                color: noirColors.muted,
              }}
            >
              {headline}
            </p>
          )}
        </div>
      </header>

      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: `${mainPercent}fr ${sidebarPercent}fr`,
          gap: '10px',
          alignItems: 'start',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 }}>
          <PremiumColumnList
            ctx={ctx}
            keys={mainKeys}
            customSections={customMain}
            headingStyleType="noir-bar"
            secColors={noirColors}
            isSidebar
            getOptions={() => ({ datePillBg: noirColors.accent, datePillFg: pillFg })}
            labelSuffix=" section"
            wrapInner={wrapBento}
          />
        </div>

        <aside style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 }}>
          <PremiumContactBlock
            ctx={ctx}
            headingStyleType="noir-bar"
            secColors={noirColors}
            badgeShape="circle"
            showFieldLabels
            labelColor={noirColors.headings}
            fontSizeFactor={0.84}
            wrapInner={wrapBento}
          />
          <PremiumColumnList
            ctx={ctx}
            keys={sidebarKeys}
            customSections={customSidebar}
            headingStyleType="noir-bar"
            secColors={noirColors}
            isSidebar
            labelSuffix=" section"
            wrapInner={wrapBento}
          />
        </aside>
      </div>
    </div>
  );
}
