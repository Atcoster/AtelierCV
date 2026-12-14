import { Select, Slider } from '@/components/ui';
import { LOCALE_META, SUPPORTED_LOCALES, useI18n, type AppLocale } from '@/lib/i18n';
import type {
  CVDesignConfig,
  CVLayoutConfig,
  HeaderStyleOption,
  LayoutBlueprint,
  SidebarStyleOption,
} from '@/types';
import { BLUEPRINT_OPTIONS } from '../types';
import { BLUEPRINT_LABEL_KEYS } from './inspector-constants';
import { LayoutColumnsControls } from './layout-columns-controls';
import { LayoutMarginsCard } from './layout-margins-card';
import {
  HEADER_POSITION_KEYS,
  HEADER_STYLE_KEYS,
  PAGE_BREAK_KEYS,
  SIDEBAR_STYLE_KEYS,
  SPACING_SLIDERS,
} from './layout-options';

export interface LayoutTabProps {
  design: CVDesignConfig;
  onChange: (next: CVDesignConfig) => void;
  onUpdateLayout: (patch: Partial<CVLayoutConfig>) => void;
}

/**
 * Layout controls: document locale, blueprint, column widths, headers, margins, and spacing.
 */
export function LayoutTab({
  design,
  onChange,
  onUpdateLayout,
}: LayoutTabProps) {
  const { t } = useI18n();
  const toOptions = (items: ReadonlyArray<{ value: string; labelKey: string }>) =>
    items.map((item) => ({ value: item.value, label: t(item.labelKey) }));

  return (
    <div className="space-y-4">
      <Select
        label={t('editor.documentLanguage')}
        value={design.documentLocale ?? 'en'}
        onChange={(e) =>
          onChange({ ...design, documentLocale: e.target.value as AppLocale })
        }
        options={SUPPORTED_LOCALES.map((loc) => ({
          value: loc,
          label: `${LOCALE_META[loc].code} · ${LOCALE_META[loc].nativeName}`,
        }))}
      />

      <Select
        label={t('editor.layoutBlueprint')}
        value={design.layout.blueprint}
        onChange={(e) =>
          onUpdateLayout({ blueprint: e.target.value as LayoutBlueprint })
        }
        options={BLUEPRINT_OPTIONS.map((opt) => ({
          value: opt.value,
          label: t(BLUEPRINT_LABEL_KEYS[opt.value]),
        }))}
      />

      <LayoutColumnsControls layout={design.layout} onUpdateLayout={onUpdateLayout} />

      <Select
        label={t('editor.headerPlacement')}
        value={design.layout.headerPosition}
        onChange={(e) =>
          onUpdateLayout({
            headerPosition: e.target.value as CVLayoutConfig['headerPosition'],
          })
        }
        options={toOptions(HEADER_POSITION_KEYS)}
      />

      <div className="grid grid-cols-1 @[320px]:grid-cols-2 gap-2.5">
        <Select
          label={t('editor.headerStyle')}
          value={design.layout.headerStyle ?? 'auto'}
          onChange={(e) =>
            onUpdateLayout({ headerStyle: e.target.value as HeaderStyleOption })
          }
          options={toOptions(HEADER_STYLE_KEYS)}
        />
        <Select
          label={t('editor.sidebarStyle')}
          disabled={design.layout.columns === 1}
          value={design.layout.sidebarStyle ?? 'auto'}
          onChange={(e) =>
            onUpdateLayout({ sidebarStyle: e.target.value as SidebarStyleOption })
          }
          options={toOptions(SIDEBAR_STYLE_KEYS)}
        />
      </div>

      <LayoutMarginsCard
        marginsMm={design.layout.marginsMm}
        onUpdateMargins={(marginsMm) => onUpdateLayout({ marginsMm })}
      />

      {SPACING_SLIDERS.map((s) => (
        <Slider
          key={s.key}
          label={t(s.labelKey)}
          unit=" px"
          min={s.min}
          max={s.max}
          step={s.step}
          value={design.layout[s.key]}
          onChange={(val) => onUpdateLayout({ [s.key]: val })}
        />
      ))}

      <Select
        label={t('editor.pageBreakBehavior')}
        value={design.layout.pageBreaks}
        onChange={(e) =>
          onUpdateLayout({
            pageBreaks: e.target.value as CVLayoutConfig['pageBreaks'],
          })
        }
        options={toOptions(PAGE_BREAK_KEYS)}
      />
    </div>
  );
}
