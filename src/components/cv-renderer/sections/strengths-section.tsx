import { Compass, Flame, Layers, Shield, Sparkles, Users } from 'lucide-react';
import type { CVColorConfig, CVDesignConfig, StrengthItem } from '@/types';
import { isDarkHexColor } from '../core/color-utils';

function renderStrengthGlyph(icon: StrengthItem['icon'], color: string) {
  const props = { width: 11.5, height: 11.5, strokeWidth: 2, color, 'aria-hidden': true as const };
  switch (icon) {
    case 'compass':
      return <Compass {...props} />;
    case 'layers':
      return <Layers {...props} />;
    case 'users':
      return <Users {...props} />;
    case 'shield':
      return <Shield {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'sparkles':
    default:
      return <Sparkles {...props} />;
  }
}

export function StrengthsSectionContent({
  items,
  design,
  colors,
  isSidebar,
}: {
  items: StrengthItem[];
  design: CVDesignConfig;
  colors: CVColorConfig;
  isSidebar: boolean;
}) {
  if (items.length === 0) return null;
  const avoidBreak = design.layout.pageBreaks === 'avoid-inside';
  const isDarkBg = isDarkHexColor(colors.background);
  const iconColor = isDarkBg ? '#FFFFFF' : colors.accent;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: !isSidebar && items.length > 1 ? 'repeat(2, minmax(0, 1fr))' : '1fr',
        gap: `${Math.max(6, design.layout.elementSpacingPx)}px 14px`,
      }}
    >
      {items.map((item) => (
        <div
          key={item.id}
          className={avoidBreak ? 'print-avoid-break' : undefined}
          style={{ display: 'flex', alignItems: 'flex-start', gap: '7px' }}
        >
          {!design.atsFriendlyMode && (
            <span
              aria-hidden="true"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: '2.5px',
                flexShrink: 0,
              }}
            >
              {renderStrengthGlyph(item.icon, iconColor)}
            </span>
          )}
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontWeight: 600, color: colors.headings }}>{item.title}</div>
            {item.description.trim() && (
              <p
                style={{
                  margin: '1.5px 0 0 0',
                  fontSize: `${Math.max(7.6, design.typography.fontSizePt * 0.86)}pt`,
                  color: colors.body,
                  lineHeight: design.typography.lineHeight,
                }}
              >
                {item.description.trim()}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
