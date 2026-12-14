import { Columns2 } from 'lucide-react';
import type { TemplateMetadata } from '@/types';
import { useI18n } from '@/lib/i18n';
import { Badge, Button } from '@/components/ui';
import { getTemplateGalleryCopy } from './template-i18n';

export function TemplatesCompareBar({
  compareTemplates,
  onClear,
  onOpenCompare,
}: {
  compareTemplates: TemplateMetadata[];
  onClear: () => void;
  onOpenCompare: () => void;
}) {
  const { locale, t } = useI18n();
  const copy = getTemplateGalleryCopy(locale);

  if (compareTemplates.length === 0) return null;

  return (
    <div className="sticky top-2 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-elevated)] px-4 py-3 shadow-[var(--shadow-elevated)]">
      <div className="flex flex-wrap items-center gap-2">
        <Columns2 className="h-4 w-4 text-[var(--accent-fg)]" aria-hidden="true" />
        <span className="text-[13.5px] font-semibold text-[var(--ink-primary)] tabular-nums">
          {compareTemplates.length}/3 {copy.selectedComparePrefix}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {compareTemplates.map((tpl) => (
            <Badge key={tpl.id} tone="accent">
              {tpl.name}
            </Badge>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={onClear}>
          {copy.clear}
        </Button>
        <Button variant="primary" size="sm" onClick={onOpenCompare}>
          {t('templates.compareSelected', { count: compareTemplates.length })}
        </Button>
      </div>
    </div>
  );
}
