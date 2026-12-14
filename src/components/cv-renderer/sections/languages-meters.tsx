import type { CVColorConfig, LanguageItem } from '@/types';
import { getLocalizedProficiency } from '@/lib/i18n/cv-labels';
import type { AppLocale } from '@/lib/i18n/locales';
import { isDarkHexColor } from '../core/color-utils';
import { languageProficiencyToDots, languageProficiencyToPercent } from '../core/contact-and-proficiency';

export function RingMeterSvg({
  label,
  percent,
  accentColor,
  trackColor,
  textColor,
  size = 54,
}: {
  label: string;
  percent: number;
  accentColor: string;
  trackColor: string;
  textColor: string;
  size?: number;
}) {
  const strokeWidth = 4.5;
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(100, percent)) / 100);

  return (
    <div
      data-cv-block="true"
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: '4px',
        width: undefined,
        minWidth: `${size}px`,
        height: undefined,
        flexShrink: 0,
      }}
      aria-label={`${label}: ${percent}%`}
    >
      <div style={{ position: 'relative', width: `${size}px`, height: `${size}px`, flexShrink: 0 }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={trackColor} strokeWidth={strokeWidth} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={accentColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          <span style={{ fontSize: '8.5pt', fontWeight: 700, color: textColor, fontVariantNumeric: 'tabular-nums lining-nums', lineHeight: 1 }}>
            {percent}%
          </span>
        </div>
      </div>
      <span
        style={{
          marginTop: '4px',
          fontSize: '7.4pt',
          fontWeight: 600,
          color: textColor,
          lineHeight: 1.2,
          textAlign: 'center',
          maxWidth: '76px',
          overflowWrap: 'break-word',
        }}
      >
        {label}
      </span>
    </div>
  );
}

export function LanguagesBarsGrid({
  languages,
  colors,
  isSidebar,
  capsuleTrack,
  docLocale,
}: {
  languages: LanguageItem[];
  colors: CVColorConfig;
  isSidebar: boolean;
  capsuleTrack: boolean;
  docLocale: AppLocale;
}) {
  const isDarkBg = isDarkHexColor(colors.background);
  const trackBg = capsuleTrack ? '#FFFFFF' : isDarkBg ? 'rgba(255,255,255,0.28)' : colors.dividers;
  const fillBg = capsuleTrack
    ? '#1E293B'
    : isDarkBg && isDarkHexColor(colors.accent)
      ? '#FFFFFF'
      : colors.accent;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: isSidebar ? '1fr' : 'repeat(2, minmax(0, 1fr))', gap: '7px 14px' }}>
      {languages.map((lang) => {
        const pct = languageProficiencyToPercent(lang);
        return (
          <div key={lang.id} data-cv-block="true" style={{ display: 'flex', flexDirection: 'column', gap: '2.5px', minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '6px', minWidth: 0 }}>
              <span style={{ fontWeight: 600, color: colors.headings, minWidth: 0, overflowWrap: 'break-word' }}>
                {lang.language}
              </span>
              <span style={{ fontSize: '7.5pt', color: colors.muted, flexShrink: 0, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums lining-nums' }}>
                {lang.cefrLevel || getLocalizedProficiency(lang.proficiency, docLocale)}
              </span>
            </div>
            <div
              aria-label={`${lang.language}: ${getLocalizedProficiency(lang.proficiency, docLocale)}`}
              style={{
                height: capsuleTrack ? '8px' : '4px',
                width: '100%',
                borderRadius: '9999px',
                backgroundColor: trackBg,
                padding: capsuleTrack ? '1.5px' : undefined,
                overflow: 'hidden',
              }}
            >
              <div style={{ height: '100%', width: `${pct}%`, borderRadius: '9999px', backgroundColor: fillBg }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function LanguagesDotsGrid({
  languages,
  colors,
  isSidebar,
  docLocale,
}: {
  languages: LanguageItem[];
  colors: CVColorConfig;
  isSidebar: boolean;
  docLocale: AppLocale;
}) {
  const isDarkBg = isDarkHexColor(colors.background);
  const fillBg = isDarkBg && isDarkHexColor(colors.accent) ? '#FFFFFF' : colors.accent;
  const emptyBorder = isDarkBg ? 'rgba(255,255,255,0.34)' : colors.dividers;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: isSidebar ? '1fr' : 'repeat(2, minmax(0, 1fr))', gap: '5px 14px' }}>
      {languages.map((lang) => {
        const dots = languageProficiencyToDots(lang);
        return (
          <div key={lang.id} data-cv-block="true" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', minWidth: 0 }}>
            <span style={{ fontWeight: 600, color: colors.headings, minWidth: 0, overflowWrap: 'break-word' }}>
              {lang.language}
            </span>
            <span aria-label={`${lang.language}: ${getLocalizedProficiency(lang.proficiency, docLocale)}`} style={{ display: 'inline-flex', gap: '3px', flexShrink: 0 }}>
              {[1, 2, 3, 4, 5].map((d) => (
                <span
                  key={d}
                  style={{
                    width: '6.5px',
                    height: '6.5px',
                    borderRadius: '9999px',
                    backgroundColor: d <= dots ? fillBg : 'transparent',
                    border: `1px solid ${d <= dots ? fillBg : emptyBorder}`,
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
