import type { AdditionalSection, CVColorConfig, CVCustomSection, CVDesignConfig } from '@/types';
import type { AppLocale } from '@/lib/i18n/locales';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { formatCvDate } from '../core/format-and-photo';
import { BulletList, EntryRow } from './entry-primitives';
import { SectionHeading } from './section-heading';
import {
  buildSectionInteractiveProps,
  buildSectionWrapperStyle,
  DateRightOrInline,
} from './section-helpers';

export function AdditionalSectionsBlock({
  sections,
  sectionKey,
  localizedTitle,
  design,
  variant,
  colors,
  isSidebar,
  isPrint,
  docLocale,
  onSelectSection,
  selectedSection,
}: {
  sections: AdditionalSection[];
  sectionKey: string;
  localizedTitle: string;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
  isSidebar: boolean;
  isPrint: boolean;
  docLocale: AppLocale;
  onSelectSection?: (sectionKey: string) => void;
  selectedSection?: string | null;
}) {
  const populated = sections.filter((s) => s.items.length > 0);
  if (populated.length === 0) return null;
  const avoidBreak = design.layout.pageBreaks === 'avoid-inside';
  const isInteractive = !isPrint && Boolean(onSelectSection);
  const interactiveProps = buildSectionInteractiveProps({
    sectionKey,
    title: localizedTitle,
    design,
    isPrint,
    onSelectSection,
  });
  const sectionWrapperStyle = buildSectionWrapperStyle({
    sectionKey,
    design,
    colors,
    isPrint,
    isInteractive,
    selectedSection,
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${design.layout.sectionSpacingPx}px` }}>
      {populated.map((sec) => (
        <section key={sec.id} {...interactiveProps} style={sectionWrapperStyle}>
          <SectionHeading sectionKey={sectionKey} title={sec.title} design={design} variant={variant} colors={colors} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: `${design.layout.elementSpacingPx}px` }}>
            {sec.items.map((item) => (
              <div key={item.id} className={avoidBreak ? 'print-avoid-break' : undefined}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '2px 8px' }}>
                  <div style={{ flex: '1 1 58%', minWidth: 0, overflowWrap: 'break-word' }}>
                    <span style={{ fontWeight: 600, color: colors.headings }}>{item.title}</span>
                    {item.subtitle && <span style={{ color: colors.secondary }}> · {item.subtitle}</span>}
                  </div>
                  {item.date && (
                    <DateRightOrInline
                      dateText={formatCvDate(item.date, docLocale)}
                      design={design}
                      variant={variant}
                      colors={colors}
                      isSidebar={isSidebar}
                    />
                  )}
                </div>
                {item.description && <p style={{ margin: '2px 0 0 0', color: colors.body }}>{item.description}</p>}
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function CustomSectionBlock({
  section,
  design,
  variant,
  isSidebar,
  isPrint,
  colorOverride,
  onSelectSection,
  selectedSection,
}: {
  section: CVCustomSection;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  isSidebar: boolean;
  isPrint: boolean;
  colorOverride?: CVColorConfig;
  onSelectSection?: (sectionKey: string) => void;
  selectedSection?: string | null;
}) {
  if (section.items.length === 0) return null;
  const key = `custom:${section.id}`;
  const isInteractive = !isPrint && Boolean(onSelectSection);
  const colors = colorOverride ?? design.colors;
  const interactiveProps = buildSectionInteractiveProps({
    sectionKey: key,
    title: section.title,
    design,
    isPrint,
    onSelectSection,
  });
  const wrapperStyle = buildSectionWrapperStyle({
    sectionKey: key,
    design,
    colors,
    isPrint,
    isInteractive,
    selectedSection,
  });

  return (
    <section {...interactiveProps} style={wrapperStyle}>
      <SectionHeading sectionKey="additionalSections" title={section.title} design={design} variant={variant} colors={colors} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: `${design.layout.elementSpacingPx}px` }}>
        {section.items.map((item) => (
          <EntryRow key={item.id} dateText={item.dateRange} design={design} variant={variant} colors={colors} isSidebar={isSidebar}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '2px 8px' }}>
              <div style={{ flex: '1 1 58%', minWidth: 0, overflowWrap: 'break-word' }}>
                <span style={{ fontWeight: 600, color: colors.headings }}>{item.heading}</span>
                {item.subheading && <span style={{ color: colors.secondary }}> · {item.subheading}</span>}
              </div>
              {item.dateRange && (variant.dateStyle !== 'left-gutter-column' || isSidebar) && (
                <span style={{ fontSize: '8.2pt', color: colors.muted, fontVariantNumeric: 'tabular-nums lining-nums', whiteSpace: 'nowrap', flexShrink: 0, textAlign: 'right' }}>
                  {item.dateRange}
                </span>
              )}
            </div>
            {item.description && <p style={{ margin: '2px 0 0 0', color: colors.body }}>{item.description}</p>}
            <BulletList items={item.bullets} design={design} variant={variant} colors={colors} />
          </EntryRow>
        ))}
      </div>
    </section>
  );
}
