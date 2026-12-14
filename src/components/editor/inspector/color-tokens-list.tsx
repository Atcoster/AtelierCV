import { useI18n } from '@/lib/i18n';
import type { CVDesignConfig } from '@/types';
import { COLOR_FIELDS } from './inspector-constants';

export interface ColorTokensListProps {
  colors: CVDesignConfig['colors'];
  onUpdateColors: (patch: Partial<CVDesignConfig['colors']>) => void;
}

/**
 * Individual color token picker rows for fine-tuning CV document colors.
 */
export function ColorTokensList({
  colors,
  onUpdateColors,
}: ColorTokensListProps) {
  const { t } = useI18n();

  return (
    <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
      <p className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
        {t('editor.customColorTokens')}
      </p>
      <div className="space-y-2">
        {COLOR_FIELDS.map(({ key, labelKey }) => (
          <div
            key={key}
            className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-2.5 py-1.5"
          >
            <label
              htmlFor={`color-${key}`}
              className="text-[12.5px] text-[var(--ink-primary)] truncate"
            >
              {t(labelKey)}
            </label>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="font-mono text-[11px] uppercase text-[var(--ink-muted)] tabular-nums">
                {colors[key]}
              </span>
              <input
                id={`color-${key}`}
                type="color"
                value={colors[key]}
                onChange={(e) => onUpdateColors({ [key]: e.target.value })}
                className="h-7 w-8 cursor-pointer rounded border border-[var(--border-strong)] bg-transparent p-0"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
