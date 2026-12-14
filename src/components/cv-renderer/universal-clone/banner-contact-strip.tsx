import type { CVColorConfig, UniversalCloneSpec } from '@/types';
import { ContactStack } from '../premium-parts';
import { PremiumWrappedSection } from '../premium-variants/contact-block';
import type { PremiumVariantContext } from '../premium-variants/types';
import { isSamePalette, pickContrastInk } from './color-helpers';

/** Renders the full-width horizontal contact strip anchored at the bottom of a top banner. */
export function UniversalBannerContactStrip({
  ctx,
  spec,
}: {
  ctx: PremiumVariantContext;
  spec: UniversalCloneSpec;
}) {
  if (ctx.contacts.length === 0) return null;
  const { colors, typography } = ctx.design;
  const samePalette = isSamePalette(colors, spec.palette);
  const stripBg =
    samePalette && spec.contactStripHex
      ? spec.contactStripHex
      : colors.accent.toLowerCase() !== colors.primary.toLowerCase()
        ? colors.accent
        : colors.surface;
  const stripInk = pickContrastInk(stripBg);
  const isDarkStrip = stripInk === '#FFFFFF';
  const stripColors: CVColorConfig = {
    ...colors,
    background: stripBg,
    surface: stripBg,
    primary: stripInk,
    accent: stripInk,
    headings: stripInk,
    body: stripInk,
    muted: stripInk,
  };

  return (
    <PremiumWrappedSection
      ctx={ctx}
      sectionKey="personalDetails"
      label={ctx.docLabels.micro.contactDetailsLabel}
    >
      <div
        style={{
          backgroundColor: stripBg,
          color: stripInk,
          padding: '8px 28px',
          width: '100%',
          boxSizing: 'border-box',
        }}
      >
        <ContactStack
          contacts={ctx.contacts}
          variant={ctx.variant}
          colors={stripColors}
          isPrint={ctx.isPrint}
          isInteractive={ctx.isInteractive}
          inverse={isDarkStrip}
          horizontal
          badgeShape="circle"
          fontSizePt={typography.fontSizePt * 0.8}
          locale={ctx.docLocale}
        />
      </div>
    </PremiumWrappedSection>
  );
}
