import { resolveReadableAccentText } from '../core/contrast-utils';
import { formatDateRange, getCvMicroLabels } from '../renderer-utils';
import { PremiumDatePill, TimelineEntryWrapper } from './timeline-entry';
import type { PremiumSectionContext } from './types';

/** Renders the education section entries for premium CV templates. */
export function EducationSection({ ctx }: { ctx: PremiumSectionContext }) {
  const { profile, design, colors, options, isSidebar, docLocale, dateSize, timelineMode } = ctx;
  const micro = getCvMicroLabels(docLocale);
  const baxterSidebar = timelineMode === 'baxter-spine' && isSidebar;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${design.layout.elementSpacingPx}px` }}>
      {profile.education.map((edu) => {
        const dates = formatDateRange(edu.startDate, edu.endDate, false, docLocale);
        const degreeLine = [edu.degree, edu.fieldOfStudy].filter(Boolean).join(', ');
        const inner = baxterSidebar ? (
          <div>
            <div style={{ fontWeight: 700, textTransform: 'uppercase', color: colors.headings, lineHeight: 1.25 }}>
              {edu.institution || degreeLine}
            </div>
            {degreeLine && edu.institution && (
              <div style={{ fontSize: dateSize, color: colors.secondary, marginTop: '1px' }}>{degreeLine}</div>
            )}
            {dates && (
              <div
                style={{
                  fontSize: dateSize,
                  fontWeight: 600,
                  color: resolveReadableAccentText(colors.accent, colors.background, colors.primary),
                  marginTop: '2px',
                  fontVariantNumeric: 'tabular-nums lining-nums',
                }}
              >
                {dates}
              </div>
            )}
            {(edu.gpaOrGrade || edu.honors) && (
              <div style={{ fontSize: dateSize, color: colors.muted }}>
                {[edu.gpaOrGrade ? `${micro.gradePrefix} ${edu.gpaOrGrade}` : '', edu.honors].filter(Boolean).join(' · ')}
              </div>
            )}
          </div>
        ) : (
          <div>
            <PremiumDatePill
              dates={dates}
              bg={options.datePillBg}
              fg={options.datePillFg}
              marginBottom="3px"
            />
            {options.dateBeforeRole && dates && (
              <div style={{ fontSize: dateSize, color: colors.muted }}>{dates}</div>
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
              <span
                style={{
                  fontWeight: 700,
                  color: colors.headings,
                  flex: '1 1 58%',
                  minWidth: 0,
                  overflowWrap: 'break-word',
                }}
              >
                {degreeLine || edu.institution}
              </span>
              {!options.datePillBg &&
                !options.dateBeforeRole &&
                timelineMode !== 'stacked-gutter' &&
                dates && (
                  <span
                    style={{
                      fontSize: dateSize,
                      color: colors.muted,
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
            {degreeLine && (
              <div style={{ fontSize: dateSize, color: colors.secondary }}>
                {edu.institution}
                {edu.location ? ` | ${edu.location}` : ''}
              </div>
            )}
            {(edu.gpaOrGrade || edu.honors) && (
              <div style={{ fontSize: dateSize, color: colors.muted }}>
                {[
                  edu.gpaOrGrade ? `${micro.gradePrefix} ${edu.gpaOrGrade}` : '',
                  edu.honors,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            )}
          </div>
        );

        return (
          <TimelineEntryWrapper
            key={edu.id}
            ctx={ctx}
            startRaw={edu.startDate}
            endRaw={edu.endDate}
          >
            {inner}
          </TimelineEntryWrapper>
        );
      })}
    </div>
  );
}
