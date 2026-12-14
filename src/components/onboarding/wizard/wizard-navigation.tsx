import { ArrowLeft, BookmarkCheck } from 'lucide-react';
import { Button } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { WIZARD_SECTIONS, type WizardSectionMeta } from '../types';

export interface WizardNavigationProps {
  stepIndex: number;
  currentSection: WizardSectionMeta;
  savingForLater: boolean;
  getSectionTitle: (id: string, fallback: string) => string;
  onBackToSources: () => void;
  onSaveForLater: () => Promise<void>;
  onComplete: () => void;
}

export function WizardNavigation({
  stepIndex,
  currentSection,
  savingForLater,
  getSectionTitle,
  onBackToSources,
  onSaveForLater,
  onComplete,
}: WizardNavigationProps) {
  const { t } = useI18n();

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-4 py-3">
      <div className="flex items-center gap-3 min-w-0">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBackToSources}
          leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
        >
          {t('create.allSources')}
        </Button>
        <div className="min-w-0">
          <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-[var(--ink-muted)] tabular-nums">
            {t('create.sectionProgress', {
              current: stepIndex + 1,
              total: WIZARD_SECTIONS.length,
            })}
          </p>
          <h3 className="font-display text-[19px] font-semibold text-[var(--ink-primary)] truncate">
            {getSectionTitle(currentSection.id, currentSection.title)}
          </h3>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onSaveForLater}
          loading={savingForLater}
          leftIcon={<BookmarkCheck className="h-4 w-4" aria-hidden="true" />}
        >
          {t('create.saveReturnLater')}
        </Button>
        <Button variant="ghost" size="sm" onClick={onComplete}>
          {t('create.finishWizard')}
        </Button>
      </div>
    </div>
  );
}
