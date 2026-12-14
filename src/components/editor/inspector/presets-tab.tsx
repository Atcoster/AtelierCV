import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { applyTemplateToDesign } from '@/lib/templates';
import type { CVDesignConfig } from '@/types';
import { QUICK_DESIGN_PRESETS } from '../types';
import { QUICK_PRESET_KEYS } from './inspector-constants';

export interface PresetsTabProps {
  design: CVDesignConfig;
  onChange: (next: CVDesignConfig) => void;
}

/**
 * Quick editorial design presets and template-default reset controls.
 */
export function PresetsTab({ design, onChange }: PresetsTabProps) {
  const { t } = useI18n();

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">
          {t('editor.quickPresetsTitle')}
        </h3>
        <p className="text-[12px] text-[var(--ink-secondary)]">
          {t('editor.quickPresetsSubtitle')}
        </p>
      </div>

      <div className="space-y-2">
        {QUICK_DESIGN_PRESETS.map((preset) => {
          const keys = QUICK_PRESET_KEYS[preset.id];
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChange(preset.apply(design))}
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-3 text-left hover:border-[var(--accent)] transition-colors duration-150"
            >
              <p className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                {keys ? t(keys.labelKey) : preset.label}
              </p>
              <p className="mt-0.5 text-[12px] text-[var(--ink-secondary)]">
                {keys ? t(keys.descKey) : preset.description}
              </p>
            </button>
          );
        })}
      </div>

      <div className="pt-2 border-t border-[var(--border-hairline)]">
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => onChange(applyTemplateToDesign(design.templateId, design))}
          leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('editor.resetTemplateDefaults')}
        </Button>
      </div>
    </div>
  );
}
