import type { CVColorConfig, CVDesignConfig, LanguageItem } from '@/types';
import { getLocalizedProficiency } from '@/lib/i18n/cv-labels';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { languageProficiencyToPercent, resolveVisibility } from '../core/contact-and-proficiency';
import { LanguagesBarsGrid, LanguagesDotsGrid, RingMeterSvg } from './languages-meters';

export function LanguagesSectionContent({
  languages,
  design,
  variant,
  colors,
  isSidebar,
  capsuleTrack = false,
}: {
  languages: LanguageItem[];
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
  isSidebar: boolean;
  capsuleTrack?: boolean;
}) {
  const docLocale = design.documentLocale ?? 'en';
  const visibility = resolveVisibility(design);
  const effectiveStyle =
    !visibility.showLanguageMeters &&
    (variant.languageStyle === 'bars' ||
      variant.languageStyle === 'dots' ||
      variant.languageStyle === 'rings')
      ? 'inline'
      : variant.languageStyle;

  if (effectiveStyle === 'rings') {
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 14px', justifyContent: isSidebar ? 'center' : 'flex-start' }}>
        {languages.map((lang) => (
          <RingMeterSvg
            key={lang.id}
            label={lang.language}
            percent={languageProficiencyToPercent(lang)}
            accentColor={colors.accent}
            trackColor={colors.dividers}
            textColor={colors.headings}
          />
        ))}
      </div>
    );
  }

  if (effectiveStyle === 'bars') {
    return (
      <LanguagesBarsGrid
        languages={languages}
        colors={colors}
        isSidebar={isSidebar}
        capsuleTrack={capsuleTrack}
        docLocale={docLocale}
      />
    );
  }

  if (effectiveStyle === 'dots') {
    return (
      <LanguagesDotsGrid
        languages={languages}
        colors={colors}
        isSidebar={isSidebar}
        docLocale={docLocale}
      />
    );
  }

  if (effectiveStyle === 'pills') {
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
        {languages.map((lang) => (
          <span
            key={lang.id}
            style={{
              fontSize: `${Math.max(7.6, design.typography.fontSizePt * 0.82)}pt`,
              padding: '2px 8px',
              borderRadius: '9999px',
              backgroundColor: colors.surface,
              border: `1px solid ${colors.borders}`,
              color: colors.body,
            }}
          >
            <strong style={{ color: colors.headings }}>{lang.language}</strong>
            {' · '}
            {lang.cefrLevel || getLocalizedProficiency(lang.proficiency, docLocale)}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: isSidebar ? 'column' : 'row', flexWrap: 'wrap', gap: isSidebar ? '4px' : '4px 16px' }}>
      {languages.map((lang) => (
        <div key={lang.id} style={{ display: 'flex', justifyContent: isSidebar ? 'space-between' : 'flex-start', gap: '6px' }}>
          <span style={{ fontWeight: 600, color: colors.headings }}>{lang.language}</span>
          <span style={{ color: colors.muted }}>
            {getLocalizedProficiency(lang.proficiency, docLocale)}
            {lang.cefrLevel ? ` (${lang.cefrLevel})` : ''}
          </span>
        </div>
      ))}
    </div>
  );
}
