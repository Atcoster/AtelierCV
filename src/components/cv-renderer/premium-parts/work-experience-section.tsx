import { formatLocationWithWorkMode } from '@/lib/i18n/cv-labels';
import { resolveReadableAccentText } from '../core/contrast-utils';
import { BulletList } from '../cv-sections';
import { CloneBulletList } from '../premium-clone-parts';
import { formatDateRange } from '../renderer-utils';
import { PremiumDatePill, TimelineEntryWrapper } from './timeline-entry';
import type { PremiumSectionContext } from './types';

/** Renders the work experience section entries across all premium timeline modes. */
export function WorkExperienceSection({ ctx }: { ctx: PremiumSectionContext }) {
  const {
    profile,
    design,
    variant,
    colors,
    isSidebar,
    options,
    docLocale,
    monoFamily,
    avoidBreak,
    dateSize,
    timelineMode,
    cloneArrow,
    arrowColor,
  } = ctx;
  const { typography, layout } = design;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${layout.elementSpacingPx + 3}px` }}>
      {profile.workExperience.map((exp) => {
        const dates = formatDateRange(exp.startDate, exp.endDate, exp.isCurrent, docLocale);
        const locationLabel = formatLocationWithWorkMode(exp.location, exp.workMode, docLocale);
        const useLeftDate =
          !isSidebar &&
          !cloneArrow &&
          variant.dateStyle === 'left-gutter-column' &&
          timelineMode !== 'stacked-gutter' &&
          timelineMode !== 'dots';

        if (useLeftDate) {
          return (
            <div
              key={exp.id}
              className={avoidBreak ? 'print-avoid-break' : undefined}
              style={{
                display: 'grid',
                gridTemplateColumns: '94px 1fr',
                gap: '10px',
              }}
            >
              <div
                style={{
                  fontSize: dateSize,
                  color: colors.muted,
                  fontWeight: 600,
                  fontVariantNumeric: 'tabular-nums lining-nums',
                }}
              >
                {dates}
                {exp.company && (
                  <div style={{ fontWeight: 400, marginTop: '2px', color: colors.secondary }}>
                    {exp.company}
                  </div>
                )}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, color: colors.headings }}>{exp.role}</div>
                {exp.summary.trim() && (
                  <p style={{ margin: '2px 0 0 0', color: colors.body }}>{exp.summary.trim()}</p>
                )}
                <BulletList items={exp.highlights} design={design} variant={variant} colors={colors} />
              </div>
            </div>
          );
        }

        const isBaxterMain = timelineMode === 'baxter-spine' && !isSidebar;
        const inner = (
          <div>
            <PremiumDatePill
              dates={dates}
              bg={options.datePillBg}
              fg={options.datePillFg}
              marginBottom="4px"
            />
            {options.dateBeforeRole && dates && (
              <div
                style={{
                  fontSize: dateSize,
                  color: colors.muted,
                  marginBottom: '1px',
                  fontVariantNumeric: 'tabular-nums lining-nums',
                }}
              >
                {dates}
              </div>
            )}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                gap: '2px 8px',
              }}
            >
              <div
                style={{
                  fontWeight: 700,
                  textTransform: isBaxterMain ? 'uppercase' : undefined,
                  color: colors.headings,
                  flex: '1 1 58%',
                  minWidth: 0,
                  overflowWrap: 'break-word',
                }}
              >
                {exp.role}
              </div>
              {!options.datePillBg &&
                !options.dateBeforeRole &&
                timelineMode !== 'stacked-gutter' &&
                dates && (
                  <span
                    style={{
                      fontFamily: !isBaxterMain && variant.dateStyle === 'right-aligned-mono' ? monoFamily : undefined,
                      fontSize: dateSize,
                      fontWeight: isBaxterMain ? 600 : undefined,
                      color: isBaxterMain
                        ? resolveReadableAccentText(colors.accent, colors.background, colors.primary)
                        : colors.muted,
                      fontVariantNumeric: 'tabular-nums lining-nums',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                      textAlign: 'right',
                    }}
                  >
                    {dates}
                  </span>
                )}
            </div>
            <div
              style={{
                fontSize: dateSize,
                fontStyle: isBaxterMain ? 'italic' : undefined,
                color: colors.secondary,
                marginTop: '1px',
              }}
            >
              {exp.company}
              {locationLabel ? ` | ${locationLabel}` : ''}
            </div>
            {exp.summary.trim() && (
              <p style={{ margin: '3px 0 0 0', color: colors.body }}>{exp.summary.trim()}</p>
            )}
            {cloneArrow ? (
              <CloneBulletList
                items={exp.highlights}
                color={colors.body}
                bulletColor={arrowColor}
                lineHeight={typography.lineHeight}
              />
            ) : (
              <BulletList items={exp.highlights} design={design} variant={variant} colors={colors} />
            )}
          </div>
        );

        return (
          <TimelineEntryWrapper
            key={exp.id}
            ctx={ctx}
            startRaw={exp.startDate}
            endRaw={exp.endDate}
            isCurrent={exp.isCurrent}
          >
            {inner}
          </TimelineEntryWrapper>
        );
      })}
    </div>
  );
}
