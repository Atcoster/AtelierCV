import { Select, Slider } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CVLayoutConfig } from '@/types';

export interface LayoutColumnsControlsProps {
  layout: CVLayoutConfig;
  onUpdateLayout: (patch: Partial<CVLayoutConfig>) => void;
}

/**
 * Column count, sidebar side, and main/sidebar width ratio controls.
 */
export function LayoutColumnsControls({
  layout,
  onUpdateLayout,
}: LayoutColumnsControlsProps) {
  const { t } = useI18n();

  return (
    <>
      <div className="grid grid-cols-1 @[320px]:grid-cols-2 gap-2.5">
        <Select
          label={t('editor.columnsLabel')}
          value={String(layout.columns)}
          onChange={(e) => {
            const cols = Number(e.target.value) as 1 | 2;
            onUpdateLayout({
              columns: cols,
              sidebarPosition:
                cols === 1
                  ? 'none'
                  : layout.sidebarPosition === 'none'
                    ? 'left'
                    : layout.sidebarPosition,
              columnWidth:
                cols === 1
                  ? { mainPercent: 100, sidebarPercent: 0 }
                  : { mainPercent: 68, sidebarPercent: 32 },
            });
          }}
          options={[
            { value: '1', label: t('editor.oneColumn') },
            { value: '2', label: t('editor.twoColumns') },
          ]}
        />
        <Select
          label={t('editor.sidebarSide')}
          disabled={layout.columns === 1}
          value={layout.sidebarPosition}
          onChange={(e) =>
            onUpdateLayout({
              sidebarPosition: e.target.value as CVLayoutConfig['sidebarPosition'],
            })
          }
          options={[
            { value: 'left', label: t('editor.sideLeft') },
            { value: 'right', label: t('editor.sideRight') },
            { value: 'none', label: t('common.none') },
          ]}
        />
      </div>

      {layout.columns === 2 && (
        <Slider
          label={t('editor.mainColumnWidth')}
          unit="%"
          min={50}
          max={80}
          step={1}
          value={layout.columnWidth.mainPercent}
          onChange={(val) =>
            onUpdateLayout({
              columnWidth: { mainPercent: val, sidebarPercent: 100 - val },
            })
          }
        />
      )}
    </>
  );
}
