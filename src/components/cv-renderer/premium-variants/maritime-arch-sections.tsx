import { Anchor, Bike, BookOpen, Camera, Code2, Coffee, Compass, Music, Palette, Plane } from 'lucide-react';
import type { CVColorConfig } from '@/types';
import { formatLocationWithWorkMode, getLocalizedProficiency } from '@/lib/i18n/cv-labels';
import { BulletList } from '../cv-sections';
import {
  contrastInkForBg, displayUrl, formatCvDate, formatDateRange,
  getCvMicroLabels, isDarkHexColor, languageProficiencyToPercent,
} from '../renderer-utils';
import { resolveReadableAccentText } from '../sheet-backdrop-utils';
import { MaritimeVerticalDatePill } from './maritime-arch-parts';
import type { PremiumVariantContext } from './types';

function pickInterestIcon(label: string, color: string) {
  const l = label.toLowerCase();
  const p = { width: 17, height: 17, strokeWidth: 1.75, color, 'aria-hidden': true as const };
  if (/music|piano|guitar|audio|sing|jazz/.test(l)) return <Music {...p} />;
  if (/travel|flight|aviation|world|trip/.test(l)) return <Plane {...p} />;
  if (/photo|camera|film|cinema/.test(l)) return <Camera {...p} />;
  if (/read|book|write|literat|poetry/.test(l)) return <BookOpen {...p} />;
  if (/bike|cycl|sport|run|swim|fit|hike|climb/.test(l)) return <Bike {...p} />;
  if (/sail|sea|ocean|maritime|boat|surf/.test(l)) return <Anchor {...p} />;
  if (/art|paint|design|sketch|draw/.test(l)) return <Palette {...p} />;
  if (/code|tech|dev|robot|ai|hack/.test(l)) return <Code2 {...p} />;
  if (/coffee|cook|food|culinar|bake/.test(l)) return <Coffee {...p} />;
  return <Compass {...p} />;
}

export function MaritimeEducationList({ ctx, secColors }: { ctx: PremiumVariantContext; secColors: CVColorConfig }) {
  const { profile, design, docLocale } = ctx;
  const micro = getCvMicroLabels(docLocale);
  const subSize = `${Math.max(7.4, design.typography.fontSizePt * 0.82)}pt`;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${design.layout.elementSpacingPx + 2}px` }}>
      {profile.education.map((edu) => {
        const dates = formatDateRange(edu.startDate, edu.endDate, false, docLocale);
        const degreeLine = [edu.degree, edu.fieldOfStudy].filter(Boolean).join(', ');
        const detail = [edu.gpaOrGrade ? `${micro.gradePrefix} ${edu.gpaOrGrade}` : '', edu.honors, ...edu.coursework.slice(0, 2)].filter(Boolean).join(' · ');
        return (
          <div key={edu.id} data-cv-block="true" style={{ display: 'flex', alignItems: 'flex-start', gap: '9px' }}>
            <MaritimeVerticalDatePill dates={dates} accentColor={design.colors.accent} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, textTransform: 'uppercase', color: secColors.headings, lineHeight: 1.25, overflowWrap: 'break-word' }}>{degreeLine || edu.institution}</div>
              {degreeLine && <div style={{ fontSize: subSize, fontStyle: 'italic', color: secColors.secondary, marginTop: '1px' }}>{edu.institution}{edu.location ? ` · ${edu.location}` : ''}</div>}
              {detail && <div style={{ fontSize: subSize, color: secColors.body, marginTop: '2px', lineHeight: 1.35 }}>{detail}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MaritimeCompactMetaList({ items, secColors, gapPx, subSize }: {
  items: Array<{ id: string; title: string; subtitle: string; meta?: string; body?: string }>;
  secColors: CVColorConfig; gapPx: number; subSize: string;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${gapPx}px` }}>
      {items.map((item) => (
        <div key={item.id} data-cv-block="true">
          <div style={{ fontWeight: 700, textTransform: 'uppercase', color: secColors.headings, lineHeight: 1.25 }}>{item.title}</div>
          {item.subtitle && <div style={{ fontSize: subSize, fontStyle: 'italic', color: secColors.secondary }}>{item.subtitle}</div>}
          {item.meta && <div style={{ fontSize: subSize, color: secColors.muted, marginTop: '1px', fontVariantNumeric: 'tabular-nums lining-nums' }}>{item.meta}</div>}
          {item.body && <p style={{ margin: '2px 0 0 0', fontSize: subSize, color: secColors.body, lineHeight: 1.35 }}>{item.body}</p>}
        </div>
      ))}
    </div>
  );
}

export function MaritimeReferencesList({ ctx, secColors }: { ctx: PremiumVariantContext; secColors: CVColorConfig }) {
  const subSize = `${Math.max(7.4, ctx.design.typography.fontSizePt * 0.82)}pt`;
  const items = ctx.profile.recommendations.map((rec) => ({
    id: rec.id, title: rec.authorName,
    subtitle: [rec.authorTitle, rec.authorCompany].filter(Boolean).join(', '),
    meta: rec.relationship || undefined, body: rec.quote ? `“${rec.quote}”` : undefined,
  }));
  return <MaritimeCompactMetaList items={items} secColors={secColors} gapPx={ctx.design.layout.elementSpacingPx + 2} subSize={subSize} />;
}

export function MaritimeCertificationsList({ ctx, secColors }: { ctx: PremiumVariantContext; secColors: CVColorConfig }) {
  const subSize = `${Math.max(7.4, ctx.design.typography.fontSizePt * 0.82)}pt`;
  const items = ctx.profile.certifications.map((cert) => ({
    id: cert.id, title: cert.name, subtitle: cert.issuer,
    meta: [cert.issueDate ? formatCvDate(cert.issueDate, ctx.docLocale) : '', cert.credentialId].filter(Boolean).join(' · ') || undefined,
  }));
  return <MaritimeCompactMetaList items={items} secColors={secColors} gapPx={Math.max(5, ctx.design.layout.elementSpacingPx)} subSize={subSize} />;
}

export function MaritimeLanguagesRings({ ctx, secColors, isSidebar }: {
  ctx: PremiumVariantContext; secColors: CVColorConfig; isSidebar: boolean;
}) {
  const { profile, design, visibility, docLocale } = ctx;
  const { colors } = design;
  if (!visibility.showLanguageMeters) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {profile.languages.map((lang) => (
          <div key={lang.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
            <span style={{ fontWeight: 700, textTransform: 'uppercase', color: secColors.headings }}>{lang.language}</span>
            <span style={{ color: secColors.muted }}>{lang.cefrLevel || getLocalizedProficiency(lang.proficiency, docLocale)}</span>
          </div>
        ))}
      </div>
    );
  }
  const [size, sw] = [56, 4.5];
  const r = (size - sw) / 2;
  const c = 2 * Math.PI * r;
  const centerFill = colors.primary;
  const ringText = contrastInkForBg(centerFill, '#FFFFFF', '#181613');
  const ringSub = isDarkHexColor(centerFill) ? 'rgba(255,255,255,0.88)' : 'rgba(24,22,19,0.78)';
  const trackStroke = isSidebar ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.28)';

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'flex-start' }}>
      {profile.languages.map((lang) => {
        const pct = languageProficiencyToPercent(lang);
        const offset = c * (1 - Math.max(0, Math.min(100, pct)) / 100);
        return (
          <div key={lang.id} data-cv-block="true" aria-label={`${lang.language}: ${pct}%`} style={{ position: 'relative', width: `${size}px`, height: `${size}px`, flexShrink: 0 }}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
              <circle cx={size / 2} cy={size / 2} r={r} fill={centerFill} stroke={trackStroke} strokeWidth={sw} />
              <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colors.accent} strokeWidth={sw} strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round" transform={`rotate(-90 ${size / 2} ${size / 2})`} />
            </svg>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '5px', textAlign: 'center' }}>
              <span style={{ fontSize: '8.5pt', fontWeight: 800, color: ringText, lineHeight: 1.05, fontVariantNumeric: 'tabular-nums lining-nums' }}>{pct}%</span>
              <span style={{ fontSize: '5.5pt', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.02em', color: ringSub, lineHeight: 1.1, maxWidth: '40px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{lang.language}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function MaritimeExperienceList({ ctx, secColors, kind }: {
  ctx: PremiumVariantContext; secColors: CVColorConfig; kind: 'workExperience' | 'projects';
}) {
  const { profile, design, variant, docLocale } = ctx;
  const { typography, colors } = design;
  const items = kind === 'workExperience'
    ? profile.workExperience.map((e) => ({ id: e.id, title: e.role, subtitle: e.company, rightMeta: formatLocationWithWorkMode(e.location, e.workMode, docLocale), dates: formatDateRange(e.startDate, e.endDate, e.isCurrent, docLocale), summary: e.summary.trim(), highlights: e.highlights }))
    : profile.projects.map((p) => ({ id: p.id, title: p.name, subtitle: p.role || p.organization, rightMeta: p.url ? displayUrl(p.url) : '', dates: formatDateRange(p.startDate, p.endDate, false, docLocale), summary: p.summary.trim(), highlights: p.highlights }));
  const rightMetaColor = isDarkHexColor(secColors.background) ? secColors.accent : resolveReadableAccentText(colors.accent, secColors.background, colors.primary);
  const subSize = `${Math.max(7.6, typography.fontSizePt * 0.86)}pt`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${design.layout.elementSpacingPx + 3}px` }}>
      {items.map((item, idx) => (
        <div key={item.id} data-cv-block="true" style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', paddingBottom: idx < items.length - 1 ? `${design.layout.elementSpacingPx + 2}px` : undefined, borderBottom: idx < items.length - 1 ? `1px solid ${secColors.dividers}` : undefined }}>
          <MaritimeVerticalDatePill dates={item.dates} accentColor={colors.accent} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 700, textTransform: 'uppercase', color: secColors.headings, lineHeight: 1.25, overflowWrap: 'break-word' }}>{item.title}</div>
                {item.subtitle && <div style={{ fontSize: subSize, fontStyle: 'italic', color: secColors.secondary, marginTop: '1px' }}>{item.subtitle}</div>}
              </div>
              {item.rightMeta && <span style={{ fontSize: subSize, fontWeight: 600, color: rightMetaColor, flexShrink: 0, textAlign: 'right' }}>{item.rightMeta}</span>}
            </div>
            {item.summary && <p style={{ margin: '3px 0 0 0', color: secColors.body, lineHeight: typography.lineHeight }}>{item.summary}</p>}
            <BulletList items={item.highlights} design={design} variant={variant} colors={secColors} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MaritimeInterestsRings({ ctx, secColors }: { ctx: PremiumVariantContext; secColors: CVColorConfig }) {
  const valid = (ctx.profile.interests ?? []).filter((item) => item.label.trim().length > 0);
  if (valid.length === 0) return null;
  const { colors } = ctx.design;
  const ringBorder = isDarkHexColor(secColors.background) ? 'rgba(255,255,255,0.65)' : colors.primary;
  const iconColor = isDarkHexColor(secColors.background) ? secColors.accent : resolveReadableAccentText(colors.accent, secColors.background, colors.primary);
  const labelColor = contrastInkForBg(secColors.background, '#FFFFFF', colors.primary);

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
      {valid.map((item) => (
        <div key={item.id} data-cv-block="true" style={{ width: '58px', height: '58px', borderRadius: '9999px', border: `1.5px solid ${ringBorder}`, display: 'inline-flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '4px', gap: '2px', flexShrink: 0 }}>
          {pickInterestIcon(item.label, iconColor)}
          <span style={{ fontSize: '5.5pt', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.02em', color: labelColor, lineHeight: 1.05, textAlign: 'center', maxWidth: '46px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.label.trim()}</span>
        </div>
      ))}
    </div>
  );
}
