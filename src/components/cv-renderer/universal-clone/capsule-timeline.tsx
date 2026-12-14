import type { CareerProfile, ContentColumnBox, CVColorConfig, UniversalCloneSpec } from '@/types';
import type { UniversalZoneHeadingStyle } from '@/types/universal-clone';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { PremiumSectionBody, renderTitleForSection } from '../premium-parts';
import { PremiumWrappedSection } from '../premium-variants/contact-block';
import type { PremiumVariantContext } from '../premium-variants/types';
import { pickContrastInk } from './color-helpers';
import { UniversalZoneHeading } from './zone-headings';

export interface UniversalCapsuleTimelineProps {
  ctx: PremiumVariantContext;
  spec?: UniversalCloneSpec;
  sectionKey: 'workExperience' | 'education';
  col: ContentColumnBox;
  headingStyle: UniversalZoneHeadingStyle;
  headingColorRole: 'primary' | 'accent';
  secColors: CVColorConfig;
  paperBg: string;
  effectiveVariant: ResolvedTemplateVariantStyle;
  isSidebar: boolean;
}

/**
 * Renders work experience or education beside ONE thick rounded capsule rail
 * with centered 5x5 white rounded-square entry markers and zero duplicate timeline lines.
 */
export function UniversalCapsuleTimelineSection({
  ctx,
  spec,
  sectionKey,
  col,
  headingStyle,
  headingColorRole,
  secColors,
  paperBg,
  effectiveVariant,
  isSidebar,
}: UniversalCapsuleTimelineProps) {
  const { design, profile } = ctx;
  const title = renderTitleForSection(sectionKey, ctx.docLocale);
  const railColor = col.isDark ? secColors.accent : design.colors.primary;
  const markerColor = pickContrastInk(railColor);
  const barW = spec?.timelineBarWidthPx ?? 14;
  const markerLeft = -Math.round(barW / 2 + 14 + 2.5);

  const entryProfiles: Array<{ id: string; partial: CareerProfile }> =
    sectionKey === 'workExperience'
      ? profile.workExperience.map((exp) => ({
          id: exp.id,
          partial: { ...profile, workExperience: [exp] },
        }))
      : profile.education.map((edu) => ({
          id: edu.id,
          partial: { ...profile, education: [edu] },
        }));

  if (entryProfiles.length === 0) return null;

  return (
    <PremiumWrappedSection ctx={ctx} sectionKey={sectionKey} label={title}>
      <UniversalZoneHeading
        sectionKey={sectionKey}
        title={title}
        styleType={headingStyle}
        design={design}
        colors={secColors}
        paperBg={paperBg}
        headingColorRole={headingColorRole}
        inverse={col.isDark}
        compact={isSidebar}
        sidebarHeadingAlign={spec?.sidebarHeadingAlign}
        pillInk={spec?.pillInk}
      />
      <div
        style={{
          position: 'relative',
          paddingLeft: `${barW + 14}px`,
          display: 'flex',
          flexDirection: 'column',
          gap: `${design.layout.elementSpacingPx + 3}px`,
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            top: '2px',
            bottom: '2px',
            width: `${barW}px`,
            borderRadius: '9999px',
            backgroundColor: railColor,
            zIndex: 1,
          }}
        />
        {entryProfiles.map((entry) => (
          <div key={entry.id} style={{ position: 'relative', minWidth: 0 }}>
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: `${markerLeft}px`,
                top: '5px',
                width: '5px',
                height: '5px',
                borderRadius: '1px',
                backgroundColor: markerColor,
                zIndex: 2,
              }}
            />
            <PremiumSectionBody
              sectionKey={sectionKey}
              profile={entry.partial}
              design={design}
              variant={effectiveVariant}
              colors={secColors}
              isSidebar={isSidebar}
              isPrint={ctx.isPrint}
              isInteractive={ctx.isInteractive}
              options={{ timelineMode: 'none' }}
            />
          </div>
        ))}
      </div>
    </PremiumWrappedSection>
  );
}
