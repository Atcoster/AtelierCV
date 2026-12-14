import * as React from 'react';
import { CareerProfileSchema, type CareerProfile, type CVDocument, type JobAnalysis, type JobApplication } from '@/types';
import { useToast } from '@/components/ui';
import { computeProfileCompletion } from '@/components/dashboard/formatters';
import { ACTIVE_PROFILE_CHANGED_EVENT, notifyActiveProfileChanged } from '@/components/layout/profile-switcher';
import { useI18n } from '@/lib/i18n';
import { patchApplicationOutreachNote, runProfilePatchRequest, runQualityFixRequest, unwrapList, type ProfileResponseShape } from './tools-mutations';
import type { ProfilePatchResult, ProfileQuickPatch, QualityFixApiResponse, ToolsStudioContext } from './types';

/** Shared Career Tools studio context hook with profile-switch sync and serialized mutations. */
export function useCareerToolsContext(): ToolsStudioContext {
  const { t } = useI18n();
  const { pushToast } = useToast();

  const [profile, setProfile] = React.useState<CareerProfile | null>(null);
  const [activeProfileId, setActiveProfileId] = React.useState<string | null>(null);
  const [activePersonName, setActivePersonName] = React.useState<string>(() => t('common.unnamedPerson'));
  const [cvs, setCvs] = React.useState<CVDocument[]>([]);
  const [analyses, setAnalyses] = React.useState<JobAnalysis[]>([]);
  const [applications, setApplications] = React.useState<JobApplication[]>([]);
  const [profileCompleteness, setProfileCompleteness] = React.useState(0);
  const [profileRevision, setProfileRevision] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const skipSelfEventRef = React.useRef(false);
  const activeProfileIdRef = React.useRef<string | null>(null);
  const loadSeqRef = React.useRef(0);
  const patchChainRef = React.useRef<Promise<void>>(Promise.resolve());

  React.useEffect(() => { activeProfileIdRef.current = activeProfileId; }, [activeProfileId]);

  const reload = React.useCallback(async () => {
    const seq = ++loadSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      const [profileRes, cvsRes, analysesRes, appsRes] = await Promise.all([
        fetch('/api/profile'),
        fetch('/api/cvs'),
        fetch('/api/analyses'),
        fetch('/api/applications'),
      ]);
      const profileJson = (await profileRes.json().catch(() => ({}))) as ProfileResponseShape;
      if (!profileRes.ok) throw new Error(profileJson.error || t('tools.loadContextError'));
      if (!cvsRes.ok) throw new Error(t('tools.loadCvsError'));

      const [cvsRaw, analysesRaw, appsRaw] = await Promise.all([
        cvsRes.json().catch(() => ({})),
        analysesRes.ok ? analysesRes.json().catch(() => ({})) : [],
        appsRes.ok ? appsRes.json().catch(() => ({})) : [],
      ]);
      if (seq !== loadSeqRef.current) return;

      const parsedProfile = profileJson.profile ? CareerProfileSchema.parse(profileJson.profile) : null;
      const nextId = profileJson.profileId ?? null;
      const nextName = profileJson.label?.trim() || parsedProfile?.personalDetails.fullName.trim() || t('common.unnamedPerson');
      const nextScore = profileJson.completenessScore ?? (parsedProfile ? computeProfileCompletion(parsedProfile) : 0);

      activeProfileIdRef.current = nextId;
      setProfile(parsedProfile);
      setActiveProfileId(nextId);
      setActivePersonName(nextName);
      setProfileCompleteness(nextScore);
      setCvs(unwrapList<CVDocument>(cvsRaw, 'cvs'));
      setAnalyses(unwrapList<JobAnalysis>(analysesRaw, 'analyses'));
      setApplications(unwrapList<JobApplication>(appsRaw, 'applications'));
    } catch (err) {
      if (seq === loadSeqRef.current) setError(err instanceof Error ? err.message : t('tools.loadContextError'));
    } finally {
      if (seq === loadSeqRef.current) setLoading(false);
    }
  }, [t]);

  React.useEffect(() => { void reload(); }, [reload]);

  React.useEffect(() => {
    const onActiveProfileChanged = () => {
      if (skipSelfEventRef.current) { skipSelfEventRef.current = false; return; }
      setProfileRevision((prev) => prev + 1);
      void reload();
    };
    window.addEventListener(ACTIVE_PROFILE_CHANGED_EVENT, onActiveProfileChanged);
    return () => window.removeEventListener(ACTIVE_PROFILE_CHANGED_EVENT, onActiveProfileChanged);
  }, [reload]);

  const enqueueMutation = React.useCallback(<T,>(fn: () => Promise<T>): Promise<T> => {
    const run = patchChainRef.current.then(fn);
    patchChainRef.current = run.then(() => undefined, () => undefined);
    return run;
  }, []);

  const applyProfilePatch = React.useCallback(
    (patch: ProfileQuickPatch): Promise<ProfilePatchResult | null> =>
      enqueueMutation(async () => {
        try {
          const { result, updated, score } = await runProfilePatchRequest(activeProfileIdRef.current, patch, t('errors.saveFailed'));
          if (!activeProfileIdRef.current || activeProfileIdRef.current === result.profileId) {
            if (updated) setProfile(updated);
            setProfileCompleteness(score);
          }
          skipSelfEventRef.current = true;
          notifyActiveProfileChanged(result.profileId);
          return result;
        } catch (err) {
          pushToast({ title: err instanceof Error ? err.message : t('errors.saveFailed'), tone: 'error' });
          return null;
        }
      }),
    [enqueueMutation, pushToast, t],
  );

  const applyQualityFix: ToolsStudioContext['applyQualityFix'] = React.useCallback(
    (payload) =>
      enqueueMutation(async (): Promise<QualityFixApiResponse | null> => {
        try {
          const res = await runQualityFixRequest(activeProfileIdRef.current, payload, t('errors.saveFailed'));
          if (res.cvId) {
            setCvs((prev) =>
              prev.map((cv) =>
                cv.id === res.cvId
                  ? { ...cv, profileSnapshot: res.updatedProfile, designConfig: res.updatedDesignConfig, atsReport: cv.atsReport && typeof res.atsScore === 'number' ? { ...cv.atsReport, score: res.atsScore } : cv.atsReport }
                  : cv,
              ),
            );
          }
          if (res.syncedProfile && res.profileId && (!activeProfileIdRef.current || activeProfileIdRef.current === res.profileId)) {
            setProfile(res.updatedProfile);
            setProfileCompleteness(typeof res.completenessScore === 'number' ? res.completenessScore : computeProfileCompletion(res.updatedProfile));
            skipSelfEventRef.current = true;
            notifyActiveProfileChanged(res.profileId);
          }
          return res;
        } catch (err) {
          pushToast({ title: err instanceof Error ? err.message : t('errors.saveFailed'), tone: 'error' });
          return null;
        }
      }),
    [enqueueMutation, pushToast, t],
  );

  const addKeyAchievement: ToolsStudioContext['addKeyAchievement'] = React.useCallback(
    async (item) => Boolean(await applyQualityFix({ syncProfile: true, inlineFix: { kind: 'add-achievement', ...item } })),
    [applyQualityFix],
  );

  const logApplicationOutreach: ToolsStudioContext['logApplicationOutreach'] = React.useCallback(
    async (appId, summary) => {
      const target = applications.find((a) => a.id === appId);
      if (!target) return false;
      try {
        const updated = await patchApplicationOutreachNote(target, summary, t('errors.saveFailed'));
        setApplications((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
        return true;
      } catch (err) {
        pushToast({ title: err instanceof Error ? err.message : t('errors.saveFailed'), tone: 'error' });
        return false;
      }
    },
    [applications, pushToast, t],
  );

  const registerJobAnalysis = React.useCallback((analysis: JobAnalysis) => {
    setAnalyses((prev) => [analysis, ...prev.filter((a) => a.id !== analysis.id)]);
  }, []);

  const copyText = React.useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        pushToast({ title: t('tools.copied'), description: label, tone: 'success' });
      } catch {
        pushToast({ title: t('tools.copyUnavailableTitle'), description: t('tools.copyUnavailableDesc'), tone: 'warning' });
      }
    },
    [pushToast, t],
  );

  return {
    profile, activeProfileId, activePersonName, cvs, analyses, applications,
    profileCompleteness, profileRevision, loading, error, reload,
    applyProfilePatch, applyQualityFix, addKeyAchievement, logApplicationOutreach, registerJobAnalysis, copyText,
  };
}
