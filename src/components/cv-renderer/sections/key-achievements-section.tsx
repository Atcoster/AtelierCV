import { Award, Star, Target, TrendingUp, Trophy, Zap } from 'lucide-react';
import type { CVColorConfig, CVDesignConfig, KeyAchievementItem } from '@/types';
import { hexToRgba, isDarkHexColor } from '../core/color-utils';

function renderAchievementGlyph(icon: KeyAchievementItem['icon'], color: string) {
  const props = { width: 11, height: 11, strokeWidth: 2.1, color, 'aria-hidden': true as const };
  switch (icon) {
    case 'target':
      return <Target {...props} />;
    case 'zap':
      return <Zap {...props} />;
    case 'trending':
      return <TrendingUp {...props} />;
    case 'award':
      return <Award {...props} />;
    case 'star':
      return <Star {...props} />;
    case 'trophy':
    default:
      return <Trophy {...props} />;
  }
}

export function KeyAchievementsSectionContent({
  items,
  design,
  colors,
  isSidebar,
}: {
  items: KeyAchievementItem[];
  design: CVDesignConfig;
  colors: CVColorConfig;
  isSidebar: boolean;
}) {
  if (items.length === 0) return null;
  const avoidBreak = design.layout.pageBreaks === 'avoid-inside';
  const isDarkBg = isDarkHexColor(colors.background);
  const badgeBg = isDarkBg ? 'rgba(255,255,255,0.14)' : hexToRgba(colors.accent, 0.12);
  const badgeBorder = isDarkBg ? 'rgba(255,255,255,0.28)' : hexToRgba(colors.accent, 0.28);
  const iconColor = isDarkBg ? '#FFFFFF' : colors.accent;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: !isSidebar && items.length > 1 ? 'repeat(2, minmax(0, 1fr))' : '1fr',
        gap: isSidebar ? '8px' : '9px 14px',
      }}
    >
      {items.map((item) => (
        <div
          key={item.id}
          className={avoidBreak ? 'print-avoid-break' : undefined}
          style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}
        >
          {!design.atsFriendlyMode && (
            <span
              aria-hidden="true"
              style={{
                width: '20px',
                height: '20px',
                borderRadius: '5px',
                backgroundColor: badgeBg,
                border: `1px solid ${badgeBorder}`,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                marginTop: '1px',
              }}
            >
              {renderAchievementGlyph(item.icon, iconColor)}
            </span>
          )}
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: '3px 6px' }}>
              <span style={{ fontWeight: 700, color: colors.headings }}>{item.title}</span>
              {item.metric.trim() && (
                <span
                  style={
                    design.atsFriendlyMode
                      ? {
                          fontSize: `${Math.max(7.4, design.typography.fontSizePt * 0.8)}pt`,
                          fontWeight: 600,
                          color: colors.primary,
                          fontVariantNumeric: 'tabular-nums lining-nums',
                        }
                      : {
                          fontSize: `${Math.max(7.2, design.typography.fontSizePt * 0.78)}pt`,
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: '9999px',
                          backgroundColor: badgeBg,
                          border: `1px solid ${badgeBorder}`,
                          color: iconColor,
                          fontVariantNumeric: 'tabular-nums lining-nums',
                          whiteSpace: 'nowrap',
                        }
                  }
                >
                  {item.metric.trim()}
                </span>
              )}
            </div>
            {item.description.trim() && (
              <p
                style={{
                  margin: '2px 0 0 0',
                  fontSize: `${Math.max(7.6, design.typography.fontSizePt * 0.88)}pt`,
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
