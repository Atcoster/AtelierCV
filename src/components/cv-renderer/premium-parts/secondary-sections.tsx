import { BulletList } from '../cv-sections';
import { CloneArrowBullet, CloneBulletList } from '../premium-clone-parts';
import { resolveReadableAccentText } from '../core/contrast-utils';
import { formatCvDate, formatDateRange } from '../renderer-utils';
import type { PremiumSectionContext } from './types';

/** Renders the volunteer section entries for premium CV templates. */
export function VolunteerSection({ ctx }: { ctx: PremiumSectionContext }) {
  const { profile, design, variant, colors, docLocale, avoidBreak, dateSize, cloneArrow, arrowColor } = ctx;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${design.layout.elementSpacingPx}px` }}>
      {profile.volunteer.map((vol) => (
        <div
          key={vol.id}
          className={avoidBreak ? 'print-avoid-break' : undefined}
          style={cloneArrow ? { display: 'flex', alignItems: 'flex-start', gap: '8px' } : undefined}
        >
          {cloneArrow && <CloneArrowBullet color={arrowColor} />}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '2px 8px' }}>
              <div style={{ flex: '1 1 58%', minWidth: 0, overflowWrap: 'break-word' }}>
                <span style={{ fontWeight: 700, color: colors.headings }}>{vol.role}</span>
                <span style={{ color: colors.secondary }}> · {vol.organization}</span>
              </div>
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
                {formatDateRange(vol.startDate, vol.endDate, false, docLocale)}
              </span>
            </div>
            {vol.summary.trim() && (
              <p style={{ margin: '2px 0 0 0', color: colors.body }}>{vol.summary.trim()}</p>
            )}
            {cloneArrow ? (
              <CloneBulletList
                items={vol.highlights}
                color={colors.body}
                bulletColor={arrowColor}
                lineHeight={design.typography.lineHeight}
              />
            ) : (
              <BulletList items={vol.highlights} design={design} variant={variant} colors={colors} />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Renders the recommendations / references section in one or two columns. */
export function RecommendationsSection({ ctx }: { ctx: PremiumSectionContext }) {
  const { profile, design, colors, isSidebar, options, avoidBreak, dateSize, cloneArrow, arrowColor } = ctx;

  if (options.twoColumnRefs && !isSidebar) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '10px 14px' }}>
        {profile.recommendations.map((rec) => (
          <div key={rec.id} className={avoidBreak ? 'print-avoid-break' : undefined}>
            <div style={{ fontWeight: 700, color: colors.headings }}>{rec.authorName}</div>
            <div style={{ fontSize: dateSize, color: colors.secondary }}>
              {[rec.authorTitle, rec.authorCompany].filter(Boolean).join(', ')}
            </div>
            {rec.quote && (
              <p style={{ margin: '3px 0 0 0', fontSize: dateSize, color: colors.muted, fontStyle: 'italic' }}>
                &ldquo;{rec.quote}&rdquo;
              </p>
            )}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${design.layout.elementSpacingPx}px` }}>
      {profile.recommendations.map((rec) => (
        <div
          key={rec.id}
          className={avoidBreak ? 'print-avoid-break' : undefined}
          style={{
            position: 'relative',
            ...(cloneArrow ? { display: 'flex', alignItems: 'flex-start', gap: '8px' } : {}),
          }}
        >
          {cloneArrow && <CloneArrowBullet color={arrowColor} />}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, color: colors.headings }}>{rec.authorName}</div>
            <div style={{ fontSize: dateSize, color: colors.secondary }}>
              {[rec.authorTitle, rec.authorCompany].filter(Boolean).join(', ')}
            </div>
            {rec.quote && (
              <p style={{ margin: '2px 0 0 0', fontSize: dateSize, color: colors.body, fontStyle: 'italic' }}>
                &ldquo;{rec.quote}&rdquo;
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Renders populated profile additional sections for premium CV templates. */
export function AdditionalSectionsList({ ctx }: { ctx: PremiumSectionContext }) {
  const { profile, design, colors, docLocale, avoidBreak, dateSize, cloneArrow, arrowColor } = ctx;
  const populated = profile.additionalSections.filter((s) => s.items.length > 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${design.layout.elementSpacingPx}px` }}>
      {populated.map((sec) => (
        <div key={sec.id} className={avoidBreak ? 'print-avoid-break' : undefined}>
          <div
            style={{
              fontWeight: 700,
              fontSize: dateSize,
              color: resolveReadableAccentText(colors.accent, colors.background, colors.primary),
              marginBottom: '3px',
            }}
          >
            {sec.title}
          </div>
          {sec.items.map((item) => (
            <div
              key={item.id}
              style={{
                marginBottom: '3px',
                ...(cloneArrow ? { display: 'flex', alignItems: 'flex-start', gap: '8px' } : {}),
              }}
            >
              {cloneArrow && <CloneArrowBullet color={arrowColor} />}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '2px 8px' }}>
                  <span style={{ fontWeight: 600, color: colors.headings, flex: '1 1 58%', minWidth: 0, overflowWrap: 'break-word' }}>
                    {item.title}
                    {item.subtitle ? ` · ${item.subtitle}` : ''}
                  </span>
                  {item.date && (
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
                      {formatCvDate(item.date, docLocale)}
                    </span>
                  )}
                </div>
                {item.description && <p style={{ margin: '1px 0 0 0', color: colors.body }}>{item.description}</p>}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
