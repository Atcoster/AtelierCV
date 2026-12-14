import * as React from 'react';
import type {
  ApplicationPipelineColumn,
  CareerProfile,
  CareerProfileRecord,
  CoverLetter,
  CVDocument,
  JobApplication,
} from '@/types';
import { ACTIVE_PROFILE_CHANGED_EVENT } from '@/components/layout/profile-switcher';
import { useI18n } from '@/lib/i18n';
import { computeProfileCompletion } from './formatters';

export function useDashboardData() {
  const { t } = useI18n();

  const [cvs, setCvs] = React.useState<CVDocument[]>([]);
  const [applications, setApplications] = React.useState<JobApplication[]>([]);
  const [applicationColumns, setApplicationColumns] = React.useState<ApplicationPipelineColumn[]>([]);
  const [coverLettersCount, setCoverLettersCount] = React.useState(0);
  const [profileCompleteness, setProfileCompleteness] = React.useState(0);
  const [activeProfileName, setActiveProfileName] = React.useState('');

  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const loadDashboard = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [cvsRes, appsRes, lettersRes, profileRes] = await Promise.all([
        fetch('/api/cvs'),
        fetch('/api/applications'),
        fetch('/api/cover-letters'),
        fetch('/api/profile'),
      ]);

      if (!cvsRes.ok) {
        const err = (await cvsRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || t('dashboard.loadErrorFallback'));
      }

      const cvsJson = (await cvsRes.json()) as { cvs?: CVDocument[] } | CVDocument[];
      setCvs(Array.isArray(cvsJson) ? cvsJson : (cvsJson.cvs ?? []));

      if (appsRes.ok) {
        const appsJson = (await appsRes.json()) as
          | { applications?: JobApplication[]; columns?: ApplicationPipelineColumn[] }
          | JobApplication[];
        if (Array.isArray(appsJson)) {
          setApplications(appsJson);
        } else {
          setApplications(appsJson.applications ?? []);
          if (Array.isArray(appsJson.columns)) {
            setApplicationColumns(appsJson.columns);
          }
        }
      }

      if (lettersRes.ok) {
        const lettersJson = (await lettersRes.json()) as
          | { coverLetters?: CoverLetter[] }
          | CoverLetter[];
        setCoverLettersCount(
          (Array.isArray(lettersJson) ? lettersJson : (lettersJson.coverLetters ?? [])).length,
        );
      }

      if (profileRes.ok) {
        const profJson = (await profileRes.json()) as {
          record?: CareerProfileRecord;
          profile?: CareerProfile;
          completenessScore?: number;
        };
        setProfileCompleteness(
          profJson.record?.completenessScore ??
            profJson.completenessScore ??
            (profJson.profile ? computeProfileCompletion(profJson.profile) : 0),
        );
        setActiveProfileName(
          profJson.profile?.personalDetails?.fullName?.trim() ||
            profJson.record?.label?.trim() ||
            '',
        );
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : t('errors.loadFailed'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  React.useEffect(() => {
    void loadDashboard();
    const onProfileChanged = () => void loadDashboard();
    window.addEventListener(ACTIVE_PROFILE_CHANGED_EVENT, onProfileChanged);
    return () => window.removeEventListener(ACTIVE_PROFILE_CHANGED_EVENT, onProfileChanged);
  }, [loadDashboard]);

  const latestCvName = React.useMemo(
    () =>
      cvs
        .map((item) => item.profileSnapshot?.personalDetails?.fullName?.trim() ?? '')
        .find((name) => Boolean(name) && name.toLowerCase() !== 'elena vance') ?? '',
    [cvs],
  );

  const activeApplicationsCount = applications.filter(
    (a) => a.status !== 'archived' && a.status !== 'rejected',
  ).length;

  return {
    cvs,
    applications,
    applicationColumns,
    coverLettersCount,
    profileCompleteness,
    activeProfileName,
    latestCvName,
    activeApplicationsCount,
    loading,
    loadError,
    loadDashboard,
  };
}
