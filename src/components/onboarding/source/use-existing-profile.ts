import * as React from 'react';
import { useI18n } from '@/lib/i18n';
import {
  type ExistingProfileRecord,
  fetchExistingProfileApi,
} from './import-file-helpers';

export function useExistingProfileLoader(
  selectedMode: string,
  activeProfileId?: string | null,
) {
  const { t } = useI18n();
  const [existingLoading, setExistingLoading] = React.useState(false);
  const [existingError, setExistingError] = React.useState<string | null>(null);
  const [existingRecord, setExistingRecord] = React.useState<ExistingProfileRecord | null>(null);
  const [existingFetched, setExistingFetched] = React.useState(false);

  React.useEffect(() => {
    setExistingFetched(false);
  }, [activeProfileId]);

  const loadExistingProfile = React.useCallback(async () => {
    setExistingLoading(true);
    setExistingError(null);
    try {
      setExistingRecord(await fetchExistingProfileApi(t('create.loadProfileError')));
      setExistingFetched(true);
    } catch (err) {
      setExistingError(err instanceof Error ? err.message : t('create.loadProfileError'));
    } finally {
      setExistingLoading(false);
    }
  }, [t]);

  React.useEffect(() => {
    if (selectedMode === 'existing' && !existingFetched && !existingLoading) {
      void loadExistingProfile();
    }
  }, [selectedMode, existingFetched, existingLoading, loadExistingProfile]);

  return {
    existingLoading,
    existingError,
    existingRecord,
    loadExistingProfile,
  };
}
