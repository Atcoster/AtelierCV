import type { CVColorConfig, CVCustomSection, CVDesignConfig } from '@/types';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { BulletList } from '../cv-sections';
import { CloneArrowBullet, CloneBulletList } from '../premium-clone-parts';
import { isDarkHexColor } from '../renderer-utils';

export interface PremiumCustomSectionBodyProps {
  section: CVCustomSection;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
  cloneArrowBullets?: boolean;
}

/** Renders a user-defined custom CV section in premium templates. */
export function PremiumCustomSectionBody({
  section,
  design,
  variant,
  colors,
  cloneArrowBullets = false,
}: PremiumCustomSectionBodyProps) {
  const avoidBreak = design.layout.pageBreaks === 'avoid-inside';
  const arrowColor = isDarkHexColor(colors.background) ? 'rgba(255,255,255,0.88)' : '#2A2A2E';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${design.layout.elementSpacingPx}px` }}>
      {section.items.map((item) => (
        <div
          key={item.id}
          className={avoidBreak ? 'print-avoid-break' : undefined}
          style={cloneArrowBullets ? { display: 'flex', alignItems: 'flex-start', gap: '8px' } : undefined}
        >
          {cloneArrowBullets && <CloneArrowBullet color={arrowColor} />}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '2px 8px' }}>
              <div style={{ flex: '1 1 58%', minWidth: 0, overflowWrap: 'break-word' }}>
                <span style={{ fontWeight: 700, color: colors.headings }}>{item.heading}</span>
                {item.subheading && <span style={{ color: colors.secondary }}> · {item.subheading}</span>}
              </div>
              {item.dateRange && (
                <span
                  style={{
                    fontSize: '7.8pt',
                    color: colors.muted,
                    fontVariantNumeric: 'tabular-nums lining-nums',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    textAlign: 'right',
                  }}
                >
                  {item.dateRange}
                </span>
              )}
            </div>
            {item.description && <p style={{ margin: '2px 0 0 0', color: colors.body }}>{item.description}</p>}
            {cloneArrowBullets ? (
              <CloneBulletList
                items={item.bullets}
                color={colors.body}
                bulletColor={arrowColor}
                lineHeight={design.typography.lineHeight}
              />
            ) : (
              <BulletList items={item.bullets} design={design} variant={variant} colors={colors} />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
