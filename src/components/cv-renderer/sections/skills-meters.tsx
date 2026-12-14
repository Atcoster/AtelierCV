import type { CVColorConfig, CVDesignConfig, SkillItem } from '@/types';
import { getLocalizedProficiency } from '@/lib/i18n/cv-labels';
import type { AppLocale } from '@/lib/i18n/locales';
import { hexToRgba, isDarkHexColor } from '../core/color-utils';

export function proficiencyToLevel(proficiency: SkillItem['proficiency']): number {
  switch (proficiency) {
    case 'expert':
      return 5;
    case 'proficient':
      return 4;
    case 'working':
      return 3;
    case 'foundational':
    default:
      return 2;
  }
}

function resolveMeterPalette(colors: CVColorConfig) {
  const isDarkBg = isDarkHexColor(colors.background);
  const fillBg = isDarkBg && isDarkHexColor(colors.accent) ? '#FFFFFF' : colors.accent;
  return {
    isDarkBg,
    trackBg: isDarkBg ? 'rgba(255,255,255,0.28)' : colors.dividers,
    emptyBorder: isDarkBg ? 'rgba(255,255,255,0.34)' : colors.dividers,
    fillBg,
  };
}

export function SkillsKnobSliders({ skills, design, colors, isSidebar, docLocale }: {
  skills: SkillItem[]; design: CVDesignConfig; colors: CVColorConfig; isSidebar: boolean; docLocale: AppLocale;
}) {
  const { isDarkBg, fillBg } = resolveMeterPalette(colors);
  const sliderTrackBg = isDarkBg ? 'rgba(255,255,255,0.28)' : hexToRgba(fillBg, 0.26);
  const isDenseSidebar = isSidebar && skills.length > 8;
  const labelPt = isDenseSidebar
    ? Math.max(7.2, design.typography.fontSizePt * 0.8)
    : Math.max(7.8, design.typography.fontSizePt * 0.88);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: isSidebar ? '1fr' : 'repeat(2, minmax(0, 1fr))', gap: isDenseSidebar ? '5px 12px' : '8px 14px' }}>
      {skills.map((sk) => {
        const pct = Math.min(92, Math.max(25, Math.round((proficiencyToLevel(sk.proficiency) / 5) * 100)));
        return (
          <div key={sk.id} data-cv-block="true" style={{ display: 'flex', flexDirection: 'column', gap: isDenseSidebar ? '3px' : '4px', minWidth: 0 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: colors.body, fontWeight: 500, fontSize: `${labelPt}pt`, overflowWrap: 'break-word', minWidth: 0 }}>
              <span aria-hidden="true" style={{ width: '5px', height: '5px', borderRadius: '9999px', backgroundColor: fillBg, flexShrink: 0 }} />
              <span style={{ minWidth: 0, overflowWrap: 'break-word' }}>{sk.name}</span>
            </span>
            <div
              aria-label={`${sk.name}: ${getLocalizedProficiency(sk.proficiency, docLocale)}`}
              style={{ position: 'relative', height: '2.5px', width: '100%', borderRadius: '9999px', backgroundColor: sliderTrackBg, marginRight: '4px' }}
            >
              <div style={{ height: '100%', width: `${pct}%`, borderRadius: '9999px', backgroundColor: fillBg }} />
              <span aria-hidden="true" style={{ position: 'absolute', left: `${pct}%`, top: '50%', transform: 'translate(-50%, -50%)', width: '8px', height: '5px', borderRadius: '2px', backgroundColor: fillBg }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function SkillsCompetenceBars({
  skills,
  colors,
  isSidebar,
  docLocale,
}: {
  skills: SkillItem[];
  colors: CVColorConfig;
  isSidebar: boolean;
  docLocale: AppLocale;
}) {
  const { trackBg, fillBg } = resolveMeterPalette(colors);
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: isSidebar ? '1fr' : 'repeat(2, minmax(0, 1fr))',
        gap: '6px 14px',
      }}
    >
      {skills.map((sk) => {
        const pct = Math.round((proficiencyToLevel(sk.proficiency) / 5) * 100);
        return (
          <div key={sk.id} data-cv-block="true" style={{ display: 'flex', flexDirection: 'column', gap: '2.5px', minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', minWidth: 0 }}>
              <span style={{ color: colors.body, fontWeight: 500, overflowWrap: 'break-word', minWidth: 0 }}>
                {sk.name}
              </span>
            </div>
            <div
              aria-label={`${sk.name}: ${getLocalizedProficiency(sk.proficiency, docLocale)}`}
              style={{ height: '4px', width: '100%', borderRadius: '9999px', backgroundColor: trackBg, overflow: 'hidden' }}
            >
              <div style={{ height: '100%', width: `${pct}%`, borderRadius: '9999px', backgroundColor: fillBg }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function SkillsDotMeters({
  skills,
  colors,
  isSidebar,
  docLocale,
}: {
  skills: SkillItem[];
  colors: CVColorConfig;
  isSidebar: boolean;
  docLocale: AppLocale;
}) {
  const { emptyBorder, fillBg } = resolveMeterPalette(colors);
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: isSidebar ? '1fr' : 'repeat(2, minmax(0, 1fr))',
        gap: '5px 14px',
      }}
    >
      {skills.map((sk) => {
        const level = proficiencyToLevel(sk.proficiency);
        return (
          <div key={sk.id} data-cv-block="true" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', minWidth: 0 }}>
            <span style={{ color: colors.body, fontWeight: 500, minWidth: 0, overflowWrap: 'break-word' }}>
              {sk.name}
            </span>
            <span
              aria-label={`${sk.name}: ${getLocalizedProficiency(sk.proficiency, docLocale)}`}
              style={{ display: 'inline-flex', gap: '3px', flexShrink: 0 }}
            >
              {[1, 2, 3, 4, 5].map((dot) => (
                <span
                  key={dot}
                  style={{
                    width: '6.5px',
                    height: '6.5px',
                    borderRadius: '9999px',
                    backgroundColor: dot <= level ? fillBg : 'transparent',
                    border: `1px solid ${dot <= level ? fillBg : emptyBorder}`,
                  }}
                />
              ))}
            </span>
          </div>
        );
      })}
    </div>
  );
}
