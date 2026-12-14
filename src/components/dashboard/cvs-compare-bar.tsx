import { GitCompare } from 'lucide-react';
import type { CVDocument } from '@/types';
import { Badge, Button } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

interface CvsCompareBarProps {
  selectedCount: number;
  compareCvA: CVDocument | null;
  compareCvB: CVDocument | null;
  onClear: () => void;
  onOpenCompare: () => void;
}

export function CvsCompareBar({
  selectedCount,
  compareCvA,
  compareCvB,
  onClear,
  onOpenCompare,
}: CvsCompareBarProps) {
  const { t } = useI18n();
  if (selectedCount < 1) return null;

  return (
    <div className="sticky top-2 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-elevated)] px-3.5 py-2.5 shadow-[var(--shadow-elevated)]">
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <GitCompare className="h-4 w-4 text-[var(--accent-fg)] shrink-0" aria-hidden="true" />
        <div className="flex flex-wrap gap-1.5 min-w-0">
          {[compareCvA, compareCvB]
            .filter((item): item is CVDocument => Boolean(item))
            .map((item) => (
              <Badge key={item.id} tone="accent" className="max-w-[200px] truncate">
                {item.title}
              </Badge>
            ))}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Button variant="ghost" size="sm" onClick={onClear}>
          {t('templates.clear')}
        </Button>
        <Button
          variant="primary"
          size="sm"
          disabled={selectedCount !== 2}
          onClick={onOpenCompare}
        >
          {t('cvs.compareButton', { count: selectedCount })}
        </Button>
      </div>
    </div>
  );
}
