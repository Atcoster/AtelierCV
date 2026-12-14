import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { BORDER_COLOR_PRESETS } from './constants';

export interface BorderColorPickerProps {
  value: string;
  onChange: (borderColor: string) => void;
}

/** Preset swatch buttons and custom color input for portrait frame borders. */
export function BorderColorPicker({ value, onChange }: BorderColorPickerProps) {
  const { t } = useI18n();

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-[var(--ink-primary)]">
        {t('photoStudio.borderColor')}
      </span>
      <div className="flex items-center gap-2">
        {BORDER_COLOR_PRESETS.map((preset) => (
          <button
            key={preset.value}
            type="button"
            aria-label={t('photoStudio.borderColorAria', {
              label: t(preset.labelKey),
            })}
            onClick={() => onChange(preset.value)}
            className={cn(
              'h-7 w-7 rounded-full border transition-transform duration-150',
              value === preset.value
                ? 'ring-2 ring-[var(--accent)] ring-offset-2 scale-105'
                : 'border-[var(--border-strong)]',
            )}
            style={{ backgroundColor: preset.value }}
          />
        ))}
        <input
          type="color"
          aria-label={t('photoStudio.customBorderColorAria')}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-7 w-8 cursor-pointer rounded border border-[var(--border-strong)] bg-transparent p-0.5"
        />
      </div>
    </div>
  );
}
