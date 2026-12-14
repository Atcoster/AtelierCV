import { Select } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export type DocxModeChoice = 'exact' | 'visual' | 'ats';

export interface DocxModeSelectorProps {
  value: DocxModeChoice;
  disabled?: boolean;
  onChange: (next: DocxModeChoice) => void;
}

/**
 * Lets the user switch Word (.docx) export between 100%-identical exact pages,
 * editable styled columns, and simple 1-column ATS text.
 */
export function DocxModeSelector({
  value,
  disabled = false,
  onChange,
}: DocxModeSelectorProps) {
  const { t } = useI18n();

  const noteText =
    value === 'exact'
      ? t('editor.exportDocxModeExactNote')
      : t('editor.exportDocxModeNote');

  return (
    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 space-y-2">
      <Select
        label={t('editor.exportDocxModeLabel')}
        value={value}
        disabled={disabled}
        onChange={(e) => {
          const next = e.target.value;
          onChange(next === 'ats' ? 'ats' : next === 'visual' ? 'visual' : 'exact');
        }}
        options={[
          { value: 'exact', label: t('editor.exportDocxModeExact') },
          { value: 'visual', label: t('editor.exportDocxModeVisual') },
          { value: 'ats', label: t('editor.exportDocxModeAts') },
        ]}
      />
      <p className="text-[12px] leading-relaxed text-[var(--ink-secondary)]">
        {noteText}
      </p>
    </div>
  );
}
