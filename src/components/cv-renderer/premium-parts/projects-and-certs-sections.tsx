import { BulletList } from '../cv-sections';
import { CloneArrowBullet, CloneBulletList } from '../premium-clone-parts';
import { resolveReadableAccentText } from '../core/contrast-utils';
import { displayUrl, formatCvDate, formatDateRange, resolveSafeHref } from '../renderer-utils';
import { TimelineEntryWrapper } from './timeline-entry';
import type { PremiumSectionContext } from './types';

/** Renders the projects section entries for premium CV templates. */
export function ProjectsSection({ ctx }: { ctx: PremiumSectionContext }) {
  const {
    profile,
    design,
    variant,
    colors,
    isPrint,
    isInteractive,
    docLocale,
    dateSize,
    cloneArrow,
    arrowColor,
  } = ctx;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${design.layout.elementSpacingPx}px` }}>
      {profile.projects.map((proj) => {
        const dates = formatDateRange(proj.startDate, proj.endDate, false, docLocale);
        const href = resolveSafeHref(proj.url);
        const inner = (
          <div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                gap: '2px 8px',
              }}
            >
              <div style={{ flex: '1 1 58%', minWidth: 0, overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                <span style={{ fontWeight: 700, color: colors.headings }}>{proj.name}</span>
                {proj.role && <span style={{ color: colors.secondary }}> · {proj.role}</span>}
                {proj.url && (
                  <span
                    style={{
                      fontSize: dateSize,
                      color: resolveReadableAccentText(colors.accent, colors.background, colors.primary),
                    }}
                  >
                    {' · '}
                    {href && !isInteractive && !isPrint ? (
                      <a href={href} style={{ color: 'inherit', textDecoration: 'none', overflowWrap: 'anywhere' }}>
                        {displayUrl(proj.url)}
                      </a>
                    ) : (
                      <span style={{ overflowWrap: 'anywhere' }}>{displayUrl(proj.url)}</span>
                    )}
                  </span>
                )}
              </div>
              {dates && (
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
            {proj.summary.trim() && (
              <p style={{ margin: '2px 0 0 0', color: colors.body }}>{proj.summary.trim()}</p>
            )}
            {cloneArrow ? (
              <CloneBulletList
                items={proj.highlights}
                color={colors.body}
                bulletColor={arrowColor}
                lineHeight={design.typography.lineHeight}
              />
            ) : (
              <BulletList items={proj.highlights} design={design} variant={variant} colors={colors} />
            )}
          </div>
        );

        return (
          <TimelineEntryWrapper
            key={proj.id}
            ctx={ctx}
            startRaw={proj.startDate}
            endRaw={proj.endDate}
          >
            {inner}
          </TimelineEntryWrapper>
        );
      })}
    </div>
  );
}

/** Renders the certifications list for premium CV templates. */
export function CertificationsSection({ ctx }: { ctx: PremiumSectionContext }) {
  const { profile, design, colors, docLocale, avoidBreak, dateSize, cloneArrow, arrowColor } = ctx;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${Math.max(4, design.layout.elementSpacingPx - 1)}px` }}>
      {profile.certifications.map((cert) => (
        <div
          key={cert.id}
          className={avoidBreak ? 'print-avoid-break' : undefined}
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: cloneArrow ? '7px' : undefined,
          }}
        >
          {cloneArrow && <CloneArrowBullet color={arrowColor} size={8} />}
          <div
            style={{
              flex: 1,
              minWidth: 0,
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              gap: '2px 8px',
            }}
          >
            <div style={{ flex: '1 1 58%', minWidth: 0, overflowWrap: 'break-word' }}>
              <span style={{ fontWeight: 600, color: colors.headings }}>{cert.name}</span>
              {cert.issuer && <span style={{ color: colors.secondary }}> — {cert.issuer}</span>}
            </div>
            {cert.issueDate && (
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
                {formatCvDate(cert.issueDate, docLocale)}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
