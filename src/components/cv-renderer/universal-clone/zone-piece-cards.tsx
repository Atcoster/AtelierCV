import type { ContentColumnBox, CVColorConfig } from '@/types';
import { getLocalizedProficiency } from '@/lib/i18n/cv-labels';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { PremiumSectionBody, renderTitleForSection } from '../premium-parts';
import { PremiumWrappedSection } from '../premium-variants/contact-block';
import type { PremiumVariantContext } from '../premium-variants/types';
import { pickContrastInk } from './color-helpers';

/** Renders the Page-1 interlocking dark primary rounded-right stadium card for the summary section. */
export function InterlockingSummaryCard({
  ctx,
  padLeftPx = 16,
}: {
  ctx: PremiumVariantContext;
  padLeftPx?: number;
}) {
  const summaryText = ctx.profile.summary.trim();
  if (!summaryText) return null;
  const { colors, typography } = ctx.design;
  const bg = colors.primary;
  const ink = pickContrastInk(bg);
  const title = renderTitleForSection('summary', ctx.docLocale);

  return (
    <PremiumWrappedSection ctx={ctx} sectionKey="summary" label={title}>
      <div style={{ backgroundColor: bg, color: ink, borderRadius: '0 9999px 9999px 0', padding: `13px 28px 13px ${padLeftPx}px` }}>
        <h2 style={{ fontFamily: ctx.headingFamily, fontSize: `${Math.max(8.2, typography.fontSizePt * 0.92)}pt`, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: ink, margin: '0 0 5px 0' }}>
          {title}
        </h2>
        <p style={{ margin: 0, color: ink, lineHeight: typography.lineHeight, overflowWrap: 'break-word' }}>
          {summaryText}
        </p>
      </div>
    </PremiumWrappedSection>
  );
}

/** Renders the Page-1 interlocking warm accent card for skills with contrast-safe text and bars. */
export function InterlockingSkillsCard({
  ctx,
  effectiveVariant,
  isSidebar,
}: {
  ctx: PremiumVariantContext;
  effectiveVariant: ResolvedTemplateVariantStyle;
  isSidebar: boolean;
}) {
  if (ctx.profile.skills.length === 0) return null;
  const { colors, typography } = ctx.design;
  const cardBg = colors.accent;
  const cardInk = pickContrastInk(cardBg);
  const isDarkCard = cardInk === '#FFFFFF';
  const title = renderTitleForSection('skills', ctx.docLocale);

  const cardColors: CVColorConfig = {
    ...colors,
    background: cardBg,
    surface: isDarkCard ? 'rgba(255,255,255,0.18)' : 'rgba(24,22,19,0.1)',
    primary: isDarkCard ? '#FFFFFF' : '#181613',
    secondary: isDarkCard ? 'rgba(255,255,255,0.86)' : 'rgba(24,22,19,0.78)',
    accent: isDarkCard ? '#FFFFFF' : colors.primary,
    headings: cardInk,
    body: cardInk,
    muted: isDarkCard ? 'rgba(255,255,255,0.8)' : 'rgba(24,22,19,0.72)',
    borders: isDarkCard ? 'rgba(255,255,255,0.34)' : 'rgba(24,22,19,0.22)',
    dividers: isDarkCard ? 'rgba(255,255,255,0.3)' : 'rgba(24,22,19,0.2)',
  };

  return (
    <PremiumWrappedSection ctx={ctx} sectionKey="skills" label={title}>
      <div
        style={{
          backgroundColor: cardBg,
          color: cardInk,
          borderRadius: '18px',
          padding: '13px 16px',
        }}
      >
        <div
          style={{
            borderBottom: `1px solid ${cardColors.dividers}`,
            paddingBottom: '4px',
            marginBottom: '8px',
          }}
        >
          <h2
            style={{
              fontFamily: ctx.headingFamily,
              fontSize: `${Math.max(8.2, typography.fontSizePt * 0.92)}pt`,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: cardInk,
              margin: 0,
            }}
          >
            {title}
          </h2>
        </div>
        <PremiumSectionBody
          sectionKey="skills"
          profile={ctx.profile}
          design={ctx.design}
          variant={effectiveVariant}
          colors={cardColors}
          isSidebar={isSidebar}
          isPrint={ctx.isPrint}
          isInteractive={ctx.isInteractive}
        />
      </div>
    </PremiumWrappedSection>
  );
}

/** Renders a 2-3 column hairline-outlined grid for languages (ideal on dark sidebars). */
export function BoxedLanguagesGrid({
  ctx,
  col,
  secColors,
}: {
  ctx: PremiumVariantContext;
  col: ContentColumnBox;
  secColors: CVColorConfig;
}) {
  const langs = ctx.profile.languages;
  if (langs.length === 0) return null;
  const cols = langs.length === 1 ? 1 : langs.length === 2 ? 2 : 3;
  const hairline = col.isDark ? 'rgba(255,255,255,0.58)' : secColors.borders;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
        borderTop: `1px solid ${hairline}`,
        borderLeft: `1px solid ${hairline}`,
      }}
    >
      {langs.map((lang) => (
        <div
          key={lang.id}
          data-cv-block="true"
          style={{
            borderRight: `1px solid ${hairline}`,
            borderBottom: `1px solid ${hairline}`,
            padding: '7px 5px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            minWidth: 0,
          }}
        >
          <div
            style={{
              fontSize: `${Math.max(6.8, ctx.design.typography.fontSizePt * 0.76)}pt`,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.03em',
              color: secColors.headings,
              overflowWrap: 'anywhere',
              lineHeight: 1.2,
            }}
          >
            {lang.language}
          </div>
          <div
            style={{
              fontSize: `${Math.max(5.9, ctx.design.typography.fontSizePt * 0.65)}pt`,
              color: col.isDark ? 'rgba(255,255,255,0.82)' : secColors.muted,
              marginTop: '1px',
            }}
          >
            {lang.cefrLevel || getLocalizedProficiency(lang.proficiency, ctx.docLocale)}
          </div>
        </div>
      ))}
    </div>
  );
}
