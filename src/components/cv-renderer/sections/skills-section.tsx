import type { CVColorConfig, CVDesignConfig, SkillItem } from '@/types';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { resolveVisibility } from '../core/contact-and-proficiency';
import { getCvMicroLabels } from '../core/section-meta';
import { SkillsCompetenceBars, SkillsDotMeters, SkillsKnobSliders } from './skills-meters';

export function SkillsSectionContent({
  skills,
  design,
  variant,
  colors,
  isSidebar,
  slashCategoryPrefix = false,
}: {
  skills: SkillItem[];
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
  isSidebar: boolean;
  slashCategoryPrefix?: boolean;
}) {
  const { typography } = design;
  const docLocale = design.documentLocale ?? 'en';
  const micro = getCvMicroLabels(docLocale);
  const visibility = resolveVisibility(design);
  const grouped = new Map<string, SkillItem[]>();
  for (const sk of skills) {
    const cat = sk.category.trim() || micro.coreSkillGroup;
    const existing = grouped.get(cat) ?? [];
    existing.push(sk);
    grouped.set(cat, existing);
  }

  // Honor showSkillMeters=false by rendering clean non-meter format
  const effectiveSkillStyle =
    !visibility.showSkillMeters &&
    (variant.skillStyle === 'competence-bars' ||
      variant.skillStyle === 'dot-meter' ||
      variant.skillStyle === 'knob-slider')
      ? 'inline-comma'
      : variant.skillStyle;

  if (effectiveSkillStyle === 'inline-comma') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {Array.from(grouped.entries()).map(([category, items]) => (
          <div key={category}>
            <span style={{ fontWeight: 600, color: colors.headings }}>
              {slashCategoryPrefix ? `// ${category}: ` : `${category}: `}
            </span>
            <span style={{ color: colors.body }}>{items.map((s) => s.name).join(', ')}</span>
          </div>
        ))}
      </div>
    );
  }

  if (effectiveSkillStyle === 'knob-slider') {
    return <SkillsKnobSliders skills={skills} design={design} colors={colors} isSidebar={isSidebar} docLocale={docLocale} />;
  }
  if (effectiveSkillStyle === 'competence-bars') {
    return <SkillsCompetenceBars skills={skills} colors={colors} isSidebar={isSidebar} docLocale={docLocale} />;
  }
  if (effectiveSkillStyle === 'dot-meter') {
    return <SkillsDotMeters skills={skills} colors={colors} isSidebar={isSidebar} docLocale={docLocale} />;
  }

  if (effectiveSkillStyle === 'compact-grid') {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: isSidebar ? '1fr' : 'repeat(2, minmax(0, 1fr))', gap: '6px 14px' }}>
        {Array.from(grouped.entries()).map(([category, items]) => (
          <div key={category}>
            <div
              style={{
                fontSize: `${Math.max(7.6, typography.fontSizePt * 0.8)}pt`,
                fontWeight: 600,
                color: colors.primary,
                textTransform: slashCategoryPrefix ? 'none' : 'uppercase',
                letterSpacing: slashCategoryPrefix ? '0.02em' : '0.05em',
                marginBottom: '2px',
              }}
            >
              {slashCategoryPrefix ? `// ${category}` : category}
            </div>
            <div style={{ color: colors.body }}>{items.map((s) => s.name).join(' · ')}</div>
          </div>
        ))}
      </div>
    );
  }

  // subtle-pills
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      {Array.from(grouped.entries()).map(([category, items]) => (
        <div key={category}>
          {grouped.size > 1 && (
            <div style={{ fontSize: `${Math.max(7.5, typography.fontSizePt * 0.78)}pt`, fontWeight: 600, color: colors.muted, marginBottom: '3px' }}>
              {slashCategoryPrefix ? `// ${category}` : category}
            </div>
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
            {items.map((sk) => (
              <span
                key={sk.id}
                style={{
                  fontSize: `${Math.max(7.8, typography.fontSizePt * 0.84)}pt`,
                  padding: '2px 7.5px',
                  borderRadius: '4px',
                  backgroundColor: colors.surface,
                  border: `1px solid ${colors.borders}`,
                  color: colors.body,
                  lineHeight: 1.32,
                }}
              >
                {sk.name}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
