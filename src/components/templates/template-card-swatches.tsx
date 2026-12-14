import * as React from 'react';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';

const CURATED_SWATCHES = ['#1B4332', '#1E3A8A', '#334155', '#7F1D1D'] as const;

export interface TemplateCardSwatchesProps {
  defaultPrimary: string;
  selectedColor: string | null;
  onSelectColor: (color: string | null) => void;
}

/**
 * Interactive 4-dot palette selector embedded on gallery cards for live color previewing.
 */
export function TemplateCardSwatches({
  defaultPrimary,
  selectedColor,
  onSelectColor,
}: TemplateCardSwatchesProps) {
  const { t } = useI18n();

  const swatches = React.useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const hex of [defaultPrimary, ...CURATED_SWATCHES]) {
      const normalized = hex.trim().toLowerCase();
      if (!normalized || seen.has(normalized)) continue;
      seen.add(normalized);
      list.push(hex);
      if (list.length >= 4) break;
    }
    return list;
  }, [defaultPrimary]);

  const activeHex = (selectedColor ?? defaultPrimary).toLowerCase();

  return (
    <div className="flex items-center gap-0.5 shrink-0" role="group" aria-label={t('templates.swatchGroupAria')}>
      {swatches.map((hex, index) => {
        const isDefault = index === 0;
        const active = hex.toLowerCase() === activeHex;
        return (
          <button
            key={hex}
            type="button"
            data-touch-compact
            aria-label={t('templates.swatchAria', { color: hex })}
            aria-pressed={active}
            onClick={(e) => {
              e.stopPropagation();
              onSelectColor(isDefault ? null : hex);
            }}
            className="inline-flex h-8 w-8 sm:h-6 sm:w-6 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <span
              className={cn(
                'h-3 w-3 rounded-full border border-black/25 transition-transform duration-150',
                active ? 'ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-[var(--bg-tray)] scale-110' : 'opacity-80 hover:opacity-100',
              )}
              style={{ backgroundColor: hex }}
            />
          </button>
        );
      })}
    </div>
  );
}
