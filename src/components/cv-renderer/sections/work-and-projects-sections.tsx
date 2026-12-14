import type { CareerProfile, CVColorConfig, CVDesignConfig } from '@/types';
import { formatLocationWithWorkMode } from '@/lib/i18n/cv-labels';
import type { AppLocale } from '@/lib/i18n/locales';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { resolveReadableAccentText } from '../core/contrast-utils';
import { displayUrl, formatDateRange, resolveSafeHref } from '../core/format-and-photo';
import { getCvMicroLabels } from '../core/section-meta';
import { BulletList, EntryRow } from './entry-primitives';
import { ProvenancePill } from './section-heading';
import { DateRightOrInline } from './section-helpers';

export function WorkExperienceBody({
  profile,
  design,
  variant,
  colors,
  isSidebar,
  isPrint,
  docLocale,
}: {
  profile: CareerProfile;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
  isSidebar: boolean;
  isPrint: boolean;
  docLocale: AppLocale;
}) {
  const micro = getCvMicroLabels(docLocale);
  const { typography, layout } = design;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${layout.elementSpacingPx + 2}px` }}>
      {profile.workExperience.map((exp) => {
        const dates = formatDateRange(exp.startDate, exp.endDate, exp.isCurrent, docLocale);
        const locationLabel = formatLocationWithWorkMode(exp.location, exp.workMode, docLocale);
        return (
          <EntryRow key={exp.id} dateText={dates} design={design} variant={variant} colors={colors} isSidebar={isSidebar}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '4px 10px' }}>
              <div style={{ flex: '1 1 58%', minWidth: 0, overflowWrap: 'break-word' }}>
                <span style={{ fontWeight: 600, color: colors.headings }}>{exp.role}</span>
                <span style={{ color: colors.secondary }}>
                  {' · '}
                  {exp.company}
                  {locationLabel ? ` (${locationLabel})` : ''}
                </span>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                <ProvenancePill refs={exp.sourceRefs} design={design} colors={colors} isPrint={isPrint} />
                <DateRightOrInline dateText={dates} design={design} variant={variant} colors={colors} isSidebar={isSidebar} />
              </div>
            </div>
            {exp.summary.trim() && (
              <p style={{ margin: '3px 0 0 0', color: colors.body }}>{exp.summary.trim()}</p>
            )}
            <BulletList items={exp.highlights} design={design} variant={variant} colors={colors} />
            {exp.technologies.length > 0 && !design.atsFriendlyMode && (
              <div style={{ marginTop: '4px', fontSize: `${Math.max(7.5, typography.fontSizePt * 0.8)}pt`, color: colors.muted }}>
                <strong style={{ fontWeight: 600 }}>{micro.stackPrefix}</strong> {exp.technologies.join(' · ')}
              </div>
            )}
          </EntryRow>
        );
      })}
    </div>
  );
}

export function ProjectsBody({
  profile,
  design,
  variant,
  colors,
  isSidebar,
  isInteractive,
  docLocale,
}: {
  profile: CareerProfile;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
  isSidebar: boolean;
  isInteractive: boolean;
  docLocale: AppLocale;
}) {
  const dateSize = `${Math.max(7.6, design.typography.fontSizePt * 0.82)}pt`;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${design.layout.elementSpacingPx}px` }}>
      {profile.projects.map((proj) => {
        const dates = formatDateRange(proj.startDate, proj.endDate, false, docLocale);
        const href = resolveSafeHref(proj.url);
        return (
          <EntryRow key={proj.id} dateText={dates} design={design} variant={variant} colors={colors} isSidebar={isSidebar}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '2px 8px' }}>
              <div style={{ flex: '1 1 58%', minWidth: 0, overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                <span style={{ fontWeight: 600, color: colors.headings }}>{proj.name}</span>
                {proj.role && <span style={{ color: colors.secondary }}> · {proj.role}</span>}
                {proj.url && (
                  <span
                    style={{
                      fontSize: dateSize,
                      color: resolveReadableAccentText(colors.accent, colors.background, colors.primary),
                    }}
                  >
                    {' · '}
                    {href && !isInteractive ? (
                      <a href={href} style={{ color: 'inherit', textDecoration: 'none', overflowWrap: 'anywhere' }}>
                        {displayUrl(proj.url)}
                      </a>
                    ) : (
                      <span style={{ overflowWrap: 'anywhere' }}>{displayUrl(proj.url)}</span>
                    )}
                  </span>
                )}
              </div>
              <DateRightOrInline dateText={dates} design={design} variant={variant} colors={colors} isSidebar={isSidebar} />
            </div>
            {proj.summary.trim() && (
              <p style={{ margin: '2px 0 0 0', color: colors.body }}>{proj.summary.trim()}</p>
            )}
            <BulletList items={proj.highlights} design={design} variant={variant} colors={colors} />
          </EntryRow>
        );
      })}
    </div>
  );
}
