import { Card, Slider } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CVLayoutConfig } from '@/types';

export interface LayoutMarginsCardProps {
  marginsMm: CVLayoutConfig['marginsMm'];
  onUpdateMargins: (next: CVLayoutConfig['marginsMm']) => void;
}

const MARGIN_SIDES: Array<{
  key: keyof CVLayoutConfig['marginsMm'];
  labelKey: string;
}> = [
  { key: 'top', labelKey: 'editor.marginTop' },
  { key: 'bottom', labelKey: 'editor.marginBottom' },
  { key: 'left', labelKey: 'editor.marginLeft' },
  { key: 'right', labelKey: 'editor.marginRight' },
];

/**
 * Four-sided page margin slider card inside the design layout tab.
 */
export function LayoutMarginsCard({
  marginsMm,
  onUpdateMargins,
}: LayoutMarginsCardProps) {
  const { t } = useI18n();

  return (
    <Card surface="tray" padding="sm" className="space-y-3">
      <p className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
        {t('editor.pageMargins')}
      </p>
      <div className="grid grid-cols-1 @[300px]:grid-cols-2 gap-3">
        {MARGIN_SIDES.map(({ key, labelKey }) => (
          <Slider
            key={key}
            label={t(labelKey)}
            unit=" mm"
            min={6}
            max={32}
            value={marginsMm[key]}
            onChange={(val) => onUpdateMargins({ ...marginsMm, [key]: val })}
          />
        ))}
      </div>
    </Card>
  );
}
