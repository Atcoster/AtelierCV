import type { CVColorConfig } from '@/types';
import { formatLocationWithWorkMode } from '@/lib/i18n/cv-labels';
import { BulletList } from '../cv-sections';
import { contrastInkForBg, formatDateRange, isDarkHexColor } from '../renderer-utils';
import { resolveReadableAccentText } from '../sheet-backdrop-utils';
import { hexLuminance, mixHexWithWhite, pickInterestOutlineIcon, pickSectionIcon } from './composable-clone-icons';
import type { PremiumVariantContext } from './types';

export function ComposableSectionBar({
  title,
  sectionKey,
  barBg,
  headingFamily,
  fontSizePt,
}: {
  title: string;
  sectionKey: string;
  barBg: string;
  headingFamily: string;
  fontSizePt: number;
}) {
  const barInk = contrastInkForBg(barBg, '#FFFFFF', '#181613');
  return (
    <div
      className="print-heading-keep"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        backgroundColor: barBg,
        color: barInk,
        padding: '5px 11px',
        marginBottom: '10px',
      }}
    >
      {pickSectionIcon(sectionKey, barInk)}
      <h2 style={{ margin: 0, fontFamily: headingFamily, fontSize: `${Math.max(8, fontSizePt * 0.9)}pt`, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: barInk }}>
        {title}:
      </h2>
    </div>
  );
}

export function ComposableExperienceList({ ctx, secColors, kind }: {
  ctx: PremiumVariantContext; secColors: CVColorConfig; kind: 'workExperience' | 'projects';
}) {
  const { profile, design, variant, docLocale } = ctx;
  const subSize = `${Math.max(7.2, design.typography.fontSizePt * 0.79)}pt`;
  const numbered = design.cloneLayout?.numberedEntries !== false;
  const numeralColor = isDarkHexColor(secColors.background) ? 'rgba(255,255,255,0.24)' : '#CBD2DA';
  const warmMetaColor = resolveReadableAccentText(design.colors.accent, secColors.background, design.colors.primary);

  if (kind === 'projects') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: `${design.layout.elementSpacingPx + 2}px` }}>
        {profile.projects.map((proj, idx) => (
          <div key={proj.id} data-cv-block="true" style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
            {numbered && <span style={{ width: '22px', flexShrink: 0, fontSize: '12.5pt', fontWeight: 700, color: numeralColor, lineHeight: 1.05 }}>{idx + 1}.</span>}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, textTransform: 'uppercase', color: secColors.headings }}>{proj.name}</div>
              {(proj.role || proj.organization) && <div style={{ fontSize: subSize, fontStyle: 'italic', color: warmMetaColor }}>{proj.role || proj.organization}</div>}
              {proj.summary.trim() && <p style={{ margin: '2px 0 0 0', color: secColors.body, lineHeight: design.typography.lineHeight }}>{proj.summary.trim()}</p>}
              <BulletList items={proj.highlights} design={design} variant={variant} colors={secColors} />
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${design.layout.elementSpacingPx + 3}px` }}>
      {profile.workExperience.map((exp, idx) => {
        const dates = formatDateRange(exp.startDate, exp.endDate, exp.isCurrent, docLocale);
        const loc = formatLocationWithWorkMode(exp.location, exp.workMode, docLocale);
        return (
          <div key={exp.id} data-cv-block="true" style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
            {numbered && <span style={{ width: '22px', flexShrink: 0, fontSize: '12.5pt', fontWeight: 700, color: numeralColor, lineHeight: 1.05, paddingTop: dates ? '10px' : 0 }}>{idx + 1}.</span>}
            <div style={{ flex: 1, minWidth: 0 }}>
              {dates && <div style={{ fontSize: `${Math.max(6.8, design.typography.fontSizePt * 0.74)}pt`, color: warmMetaColor, fontWeight: 600, fontVariantNumeric: 'tabular-nums lining-nums' }}>{dates}</div>}
              <div style={{ fontWeight: 700, fontSize: `${Math.max(8.2, design.typography.fontSizePt * 0.9)}pt`, textTransform: 'uppercase', color: secColors.headings, lineHeight: 1.25 }}>{exp.role}</div>
              <div style={{ fontSize: subSize, fontStyle: 'italic', color: warmMetaColor, marginBottom: '2px' }}>{exp.company}{loc ? ` / ${loc}` : ''}</div>
              {exp.summary.trim() && <p style={{ margin: '2px 0 0 0', fontSize: `${Math.max(7.4, design.typography.fontSizePt * 0.8)}pt`, color: secColors.body, lineHeight: 1.38 }}>{exp.summary.trim()}</p>}
              <BulletList items={exp.highlights} design={design} variant={variant} colors={secColors} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ComposableEducationList({ ctx, secColors, isSidebar }: {
  ctx: PremiumVariantContext; secColors: CVColorConfig; isSidebar: boolean;
}) {
  const { profile, design, docLocale } = ctx;
  const subSize = `${Math.max(7.2, design.typography.fontSizePt * 0.78)}pt`;
  const numbered = design.cloneLayout?.numberedEntries !== false;
  const numeralColor = isSidebar ? 'rgba(255,255,255,0.22)' : '#CBD2DA';
  const warmAccent = isSidebar ? mixHexWithWhite(design.colors.accent, 0.16) : resolveReadableAccentText(design.colors.accent, secColors.background, design.colors.primary);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${design.layout.elementSpacingPx + 3}px` }}>
      {profile.education.map((edu, idx) => {
        const dates = formatDateRange(edu.startDate, edu.endDate, false, docLocale);
        const degreeLine = [edu.degree, edu.fieldOfStudy].filter(Boolean).join(' · ');
        return (
          <div key={edu.id} data-cv-block="true" style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
            {numbered && <span style={{ width: '20px', flexShrink: 0, fontSize: '12.5pt', fontWeight: 700, color: numeralColor, lineHeight: 1.05, paddingTop: dates ? '10px' : 0 }}>{idx + 1}.</span>}
            <div style={{ flex: 1, minWidth: 0 }}>
              {dates && <div style={{ fontSize: `${Math.max(6.8, design.typography.fontSizePt * 0.74)}pt`, color: warmAccent, fontWeight: 600, fontVariantNumeric: 'tabular-nums lining-nums' }}>{dates}</div>}
              <div style={{ fontWeight: 700, fontSize: `${Math.max(8.0, design.typography.fontSizePt * 0.88)}pt`, textTransform: 'uppercase', color: secColors.headings, lineHeight: 1.24 }}>{edu.institution || degreeLine}</div>
              {degreeLine && <div style={{ fontSize: subSize, fontStyle: 'italic', color: warmAccent, marginTop: '1px' }}>{degreeLine}{edu.location ? ` · ${edu.location}` : ''}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ComposableLanguagesGrid({ ctx, secColors, isSidebar }: {
  ctx: PremiumVariantContext; secColors: CVColorConfig; isSidebar: boolean;
}) {
  const hairline = isSidebar ? 'rgba(255,255,255,0.70)' : secColors.borders;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', borderTop: `1px solid ${hairline}`, borderLeft: `1px solid ${hairline}` }}>
      {ctx.profile.languages.map((lang) => (
        <div key={lang.id} data-cv-block="true" style={{ borderRight: `1px solid ${hairline}`, borderBottom: `1px solid ${hairline}`, padding: '8px 4px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', minWidth: 0 }}>
          <div style={{ fontSize: `${Math.max(6.9, ctx.design.typography.fontSizePt * 0.76)}pt`, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.03em', color: secColors.headings, overflowWrap: 'anywhere', lineHeight: 1.2 }}>{lang.language}</div>
          {lang.cefrLevel && (
            <div style={{ fontSize: `${Math.max(6.0, ctx.design.typography.fontSizePt * 0.65)}pt`, color: secColors.muted, marginTop: '1px' }}>{lang.cefrLevel}</div>
          )}
        </div>
      ))}
    </div>
  );
}

export function ComposableInterestsBoxGrid({ ctx, secColors, isSidebar }: {
  ctx: PremiumVariantContext; secColors: CVColorConfig; isSidebar: boolean;
}) {
  const hairline = isSidebar ? 'rgba(255,255,255,0.70)' : secColors.borders;
  const iconColor = isSidebar ? mixHexWithWhite(ctx.design.colors.accent, 0.16) : ctx.design.colors.accent;
  const items = (ctx.profile.interests ?? []).filter((item) => item.label.trim().length > 0);
  if (items.length === 0) return null;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', borderTop: `1px solid ${hairline}`, borderLeft: `1px solid ${hairline}` }}>
      {items.map((item) => (
        <div key={item.id} data-cv-block="true" style={{ borderRight: `1px solid ${hairline}`, borderBottom: `1px solid ${hairline}`, padding: '9px 6px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px', textAlign: 'center', minWidth: 0 }}>
          {pickInterestOutlineIcon(item.label, iconColor)}
          <span style={{ fontSize: `${Math.max(6.7, ctx.design.typography.fontSizePt * 0.73)}pt`, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: secColors.headings, lineHeight: 1.2, overflowWrap: 'anywhere' }}>{item.label}</span>
        </div>
      ))}
    </div>
  );
}

export function ComposableReferenceCards({ ctx, accentColor }: { ctx: PremiumVariantContext; accentColor: string }) {
  const cardInk = hexLuminance(accentColor) > 0.60 ? '#181613' : '#FFFFFF';
  const numInk = cardInk === '#FFFFFF' ? 'rgba(0,0,0,0.22)' : 'rgba(24,22,19,0.26)';
  const subSize = `${Math.max(7.0, ctx.design.typography.fontSizePt * 0.76)}pt`;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '10px' }}>
      {ctx.profile.recommendations.map((rec, idx) => (
        <div key={rec.id} data-cv-block="true" style={{ backgroundColor: accentColor, color: cardInk, padding: '9px 11px', minWidth: 0 }}>
          <div style={{ fontWeight: 700, color: numInk, fontSize: '11.5pt', lineHeight: 1.05, marginBottom: '2px' }}>{idx + 1}.</div>
          <div style={{ fontWeight: 700, textTransform: 'uppercase', fontSize: `${Math.max(7.5, ctx.design.typography.fontSizePt * 0.84)}pt`, lineHeight: 1.25 }}>{rec.authorName}</div>
          {(rec.authorTitle || rec.authorCompany) && <div style={{ fontSize: subSize, opacity: 0.92 }}>{[rec.authorTitle, rec.authorCompany].filter(Boolean).join(', ')}</div>}
          {rec.quote && <p style={{ margin: '3px 0 0 0', fontSize: subSize, fontStyle: 'italic', opacity: 0.9 }}>&ldquo;{rec.quote}&rdquo;</p>}
        </div>
      ))}
    </div>
  );
}
