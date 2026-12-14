import { Briefcase, Plus, Search } from 'lucide-react';
import { Button, EmptyState } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export function ApplicationsEmptyView({
  mode,
  onCreate,
  onClearFilters,
}: {
  mode: 'none' | 'no-match';
  onCreate: () => void;
  onClearFilters: () => void;
}) {
  const { t } = useI18n();

  if (mode === 'none') {
    return (
      <EmptyState
        icon={<Briefcase className="h-5 w-5" aria-hidden="true" />}
        title={t('applications.emptyTitle')}
        description={t('applications.emptyBody')}
        action={
          <Button
            variant="primary"
            onClick={onCreate}
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            {t('applications.newApplication')}
          </Button>
        }
      />
    );
  }

  return (
    <EmptyState
      icon={<Search className="h-5 w-5" aria-hidden="true" />}
      title={t('applications.noMatchingTitle')}
      description={t('applications.noMatchingBody')}
      action={
        <Button variant="outline" onClick={onClearFilters}>
          {t('applications.clearFilters')}
        </Button>
      }
    />
  );
}
