import type { CVColorConfig, CVDesignConfig, InterestItem, LifePhilosophy } from '@/types';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { contrastInkForBg, isDarkHexColor } from '../core/color-utils';

export function LifePhilosophySectionContent({
  philosophy,
  design,
  colors,
}: {
  philosophy?: LifePhilosophy;
  design: CVDesignConfig;
  colors: CVColorConfig;
}) {
  if (!philosophy?.quote?.trim()) return null;
  const avoidBreak = design.layout.pageBreaks === 'avoid-inside';
  const isDarkBg = isDarkHexColor(colors.background);

  return (
    <blockquote
      className={avoidBreak ? 'print-avoid-break' : undefined}
      style={{
        margin: 0,
        paddingLeft: design.atsFriendlyMode ? '0px' : '10px',
        borderLeft: design.atsFriendlyMode
          ? undefined
          : `2px solid ${isDarkBg ? '#FFFFFF' : colors.accent}`,
        color: colors.body,
      }}
    >
      <p
        style={{
          margin: 0,
          fontStyle: 'italic',
          color: colors.headings,
          lineHeight: design.typography.lineHeight,
        }}
      >
        &ldquo;{philosophy.quote.trim()}&rdquo;
      </p>
      {philosophy.author?.trim() && (
        <footer
          style={{
            marginTop: '3px',
            fontSize: `${Math.max(7.4, design.typography.fontSizePt * 0.8)}pt`,
            color: colors.muted,
          }}
        >
          — {philosophy.author.trim()}
        </footer>
      )}
    </blockquote>
  );
}

export function InterestsSectionContent({
  items,
  design,
  variant,
  colors,
}: {
  items: InterestItem[];
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
}) {
  const valid = items.filter((item) => item.label.trim().length > 0);
  if (valid.length === 0) return null;

  if (design.atsFriendlyMode || variant.skillStyle === 'inline-comma') {
    return (
      <div style={{ color: colors.body }}>
        {valid.map((item) => item.label.trim()).join(' · ')}
      </div>
    );
  }

  const isDarkBg = isDarkHexColor(colors.background);
  const chipBg = isDarkBg ? 'rgba(255,255,255,0.12)' : colors.surface;
  const chipBorder = isDarkBg ? 'rgba(255,255,255,0.24)' : colors.borders;
  const chipInk = contrastInkForBg(colors.background, '#FFFFFF', colors.body);

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
      {valid.map((item) => (
        <span
          key={item.id}
          style={{
            fontSize: `${Math.max(7.6, design.typography.fontSizePt * 0.82)}pt`,
            padding: '1.5px 7px',
            borderRadius: variant.skillStyle === 'subtle-pills' ? '4px' : '9999px',
            backgroundColor: chipBg,
            border: `1px solid ${chipBorder}`,
            color: chipInk,
          }}
        >
          {item.label.trim()}
        </span>
      ))}
    </div>
  );
}
