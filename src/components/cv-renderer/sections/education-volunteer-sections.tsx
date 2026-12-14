import type { CareerProfile, CVColorConfig, CVDesignConfig } from '@/types';
import { resolveCvFontFamily } from '@/lib/fonts';
import type { AppLocale } from '@/lib/i18n/locales';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { formatCvDate, formatDateRange } from '../core/format-and-photo';
import { getCvMicroLabels } from '../core/section-meta';
import { BulletList, EntryRow } from './entry-primitives';
import { DateRightOrInline } from './section-helpers';

export function EducationBody({
  profile,
  design,
  variant,
  colors,
  isSidebar,
  docLocale,
}: {
  profile: CareerProfile;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
  isSidebar: boolean;
  docLocale: AppLocale;
}) {
  const micro = getCvMicroLabels(docLocale);
  const dateSize = `${Math.max(7.6, design.typography.fontSizePt * 0.82)}pt`;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${design.layout.elementSpacingPx}px` }}>
      {profile.education.map((edu) => {
        const dates = formatDateRange(edu.startDate, edu.endDate, false, docLocale);
        const degreeLine = [edu.degree, edu.fieldOfStudy].filter(Boolean).join(', ');
        return (
          <EntryRow key={edu.id} dateText={dates} design={design} variant={variant} colors={colors} isSidebar={isSidebar}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '2px 8px' }}>
              <div style={{ flex: '1 1 58%', minWidth: 0, overflowWrap: 'break-word' }}>
                <span style={{ fontWeight: 600, color: colors.headings }}>{degreeLine || edu.institution}</span>
                {degreeLine && <span style={{ color: colors.secondary }}> — {edu.institution}</span>}
              </div>
              <DateRightOrInline dateText={dates} design={design} variant={variant} colors={colors} isSidebar={isSidebar} />
            </div>
            {(edu.location || edu.gpaOrGrade || edu.honors) && (
              <div style={{ fontSize: dateSize, color: colors.muted, marginTop: '1px' }}>
                {[edu.location, edu.gpaOrGrade ? `${micro.gradePrefix} ${edu.gpaOrGrade}` : '', edu.honors]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            )}
          </EntryRow>
        );
      })}
    </div>
  );
}

export function CertificationsBody({
  profile,
  design,
  colors,
  docLocale,
}: {
  profile: CareerProfile;
  design: CVDesignConfig;
  colors: CVColorConfig;
  docLocale: AppLocale;
}) {
  const avoidBreak = design.layout.pageBreaks === 'avoid-inside';
  const monoFamily = resolveCvFontFamily(design.typography.monoFont);
  const dateSize = `${Math.max(7.6, design.typography.fontSizePt * 0.82)}pt`;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${Math.max(4, design.layout.elementSpacingPx - 2)}px` }}>
      {profile.certifications.map((cert) => (
        <div
          key={cert.id}
          className={avoidBreak ? 'print-avoid-break' : undefined}
          style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '2px 8px' }}
        >
          <div style={{ flex: '1 1 58%', minWidth: 0, overflowWrap: 'break-word' }}>
            <span style={{ fontWeight: 600, color: colors.headings }}>{cert.name}</span>
            {cert.issuer && <span style={{ color: colors.secondary }}> — {cert.issuer}</span>}
          </div>
          {cert.issueDate && (
            <span style={{ fontFamily: monoFamily, fontSize: dateSize, color: colors.muted, fontVariantNumeric: 'tabular-nums lining-nums', whiteSpace: 'nowrap', flexShrink: 0, textAlign: 'right' }}>
              {formatCvDate(cert.issueDate, docLocale)}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

export function VolunteerBody({
  profile,
  design,
  variant,
  colors,
  isSidebar,
  docLocale,
}: {
  profile: CareerProfile;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
  isSidebar: boolean;
  docLocale: AppLocale;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${design.layout.elementSpacingPx}px` }}>
      {profile.volunteer.map((vol) => {
        const dates = formatDateRange(vol.startDate, vol.endDate, false, docLocale);
        return (
          <EntryRow key={vol.id} dateText={dates} design={design} variant={variant} colors={colors} isSidebar={isSidebar}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '2px 8px' }}>
              <div style={{ flex: '1 1 58%', minWidth: 0, overflowWrap: 'break-word' }}>
                <span style={{ fontWeight: 600, color: colors.headings }}>{vol.role}</span>
                <span style={{ color: colors.secondary }}> · {vol.organization}</span>
              </div>
              <DateRightOrInline dateText={dates} design={design} variant={variant} colors={colors} isSidebar={isSidebar} />
            </div>
            {vol.summary.trim() && <p style={{ margin: '2px 0 0 0', color: colors.body }}>{vol.summary.trim()}</p>}
            <BulletList items={vol.highlights} design={design} variant={variant} colors={colors} />
          </EntryRow>
        );
      })}
    </div>
  );
}

export function RecommendationsBody({
  profile,
  design,
  colors,
  docLocale,
}: {
  profile: CareerProfile;
  design: CVDesignConfig;
  colors: CVColorConfig;
  docLocale: AppLocale;
}) {
  const avoidBreak = design.layout.pageBreaks === 'avoid-inside';
  const micro = getCvMicroLabels(docLocale);
  const dateSize = `${Math.max(7.6, design.typography.fontSizePt * 0.82)}pt`;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${design.layout.elementSpacingPx}px` }}>
      {profile.recommendations.map((rec) => (
        <blockquote
          key={rec.id}
          className={avoidBreak ? 'print-avoid-break' : undefined}
          style={{ margin: 0, paddingLeft: '10px', borderLeft: `2px solid ${colors.dividers}`, color: colors.body }}
        >
          <p style={{ margin: 0, fontStyle: 'italic' }}>&ldquo;{rec.quote}&rdquo;</p>
          <footer style={{ marginTop: '3px', fontSize: dateSize, color: colors.muted }}>
            — {rec.authorName}
            {rec.authorTitle ? `, ${rec.authorTitle}` : ''}
            {rec.authorCompany ? ` ${micro.atConnector} ${rec.authorCompany}` : ''}
          </footer>
        </blockquote>
      ))}
    </div>
  );
}
