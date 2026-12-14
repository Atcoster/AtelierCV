import * as React from 'react';
import { useNavigate } from 'react-router';
import { CareerProfileSchema, type ProfileSummary } from '@/types';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/components/ui';

export const ACTIVE_PROFILE_CHANGED_EVENT = 'atelier:active-profile-changed';

export function notifyActiveProfileChanged(profileId?: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<{ profileId?: string }>(ACTIVE_PROFILE_CHANGED_EVENT, { detail: { profileId } }));
}

export function useProfileManager(enabled: boolean) {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [profiles, setProfiles] = React.useState<ProfileSummary[]>([]);
  const [switchingId, setSwitchingId] = React.useState<string | null>(null);
  const [newOpen, setNewOpen] = React.useState(false);
  const [newName, setNewName] = React.useState('');
  const [creating, setCreating] = React.useState(false);
  const [createError, setCreateError] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<ProfileSummary | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const fetchProfiles = React.useCallback(async () => {
    if (!enabled) return;
    try {
      const res = await fetch('/api/profiles');
      if (!res.ok) return;
      const data = (await res.json().catch(() => ({}))) as { profiles?: ProfileSummary[] };
      if (Array.isArray(data.profiles)) setProfiles(data.profiles);
    } catch {
      // Non-fatal: sidebar footer keeps last known profile list
    }
  }, [enabled]);

  React.useEffect(() => {
    if (!enabled) {
      setProfiles([]);
      return;
    }
    void fetchProfiles();
    const onChanged = () => void fetchProfiles();
    window.addEventListener(ACTIVE_PROFILE_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(ACTIVE_PROFILE_CHANGED_EVENT, onChanged);
  }, [enabled, fetchProfiles]);

  const activeProfile = profiles.find((p) => p.isActive) ?? profiles[0] ?? null;
  const isLastProfile = profiles.length <= 1;

  const getProfileDisplayName = React.useCallback(
    (item: ProfileSummary | null): string =>
      item?.label.trim() || item?.fullName.trim() || t('common.unnamedPerson'),
    [t],
  );

  const handleActivate = React.useCallback(
    async (target: ProfileSummary) => {
      if (switchingId || target.isActive) return;
      setSwitchingId(target.id);
      try {
        const res = await fetch(`/api/profiles/${encodeURIComponent(target.id)}/activate`, { method: 'POST' });
        const data = (await res.json().catch(() => ({}))) as { profiles?: ProfileSummary[]; error?: string };
        if (!res.ok) throw new Error(data.error || t('errors.saveFailed'));
        if (Array.isArray(data.profiles)) setProfiles(data.profiles);
        notifyActiveProfileChanged(target.id);
        pushToast({ title: t('common.personSwitchedToast', { name: getProfileDisplayName(target) }), tone: 'success' });
      } catch (err) {
        pushToast({ title: err instanceof Error ? err.message : t('errors.saveFailed'), tone: 'error' });
      } finally {
        setSwitchingId(null);
      }
    },
    [switchingId, t, pushToast, getProfileDisplayName],
  );

  const handleCreate = React.useCallback(
    async (goToImport: boolean) => {
      if (creating) return;
      setCreating(true);
      setCreateError(null);
      const trimmed = newName.trim();
      try {
        const res = await fetch('/api/profiles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ label: trimmed, activate: true }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          profileId?: string;
          label?: string;
          profiles?: ProfileSummary[];
          error?: string;
        };
        if (res.ok && Array.isArray(data.profiles)) {
          setProfiles(data.profiles);
        }
        if (!res.ok) throw new Error(data.error || t('errors.saveFailed'));
        notifyActiveProfileChanged(data.profileId);
        pushToast({ title: t('common.personCreatedToast', { name: trimmed || data.label?.trim() || t('common.unnamedPerson') }), tone: 'success' });
        setNewOpen(false);
        setNewName('');
        if (goToImport) navigate('/create');
      } catch (err) {
        setCreateError(err instanceof Error ? err.message : t('errors.saveFailed'));
      } finally {
        setCreating(false);
      }
    },
    [creating, newName, t, pushToast, navigate],
  );

  const handleConfirmDelete = React.useCallback(async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      if (profiles.length <= 1) {
        const blank = CareerProfileSchema.parse({});
        const res = await fetch(`/api/profiles/${encodeURIComponent(deleteTarget.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ label: '', profile: blank }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          profiles?: ProfileSummary[];
          error?: string;
        };
        if (!res.ok) throw new Error(data.error || t('errors.saveFailed'));
        if (Array.isArray(data.profiles)) setProfiles(data.profiles);
        notifyActiveProfileChanged(deleteTarget.id);
        pushToast({ title: t('common.personClearedToast'), tone: 'success' });
      } else {
        const res = await fetch(`/api/profiles/${encodeURIComponent(deleteTarget.id)}`, {
          method: 'DELETE',
        });
        const data = (await res.json().catch(() => ({}))) as {
          activeProfileId?: string | null;
          profiles?: ProfileSummary[];
          error?: string;
        };
        if (!res.ok) throw new Error(data.error || t('errors.saveFailed'));
        if (Array.isArray(data.profiles)) setProfiles(data.profiles);
        notifyActiveProfileChanged(data.activeProfileId ?? undefined);
        pushToast({ title: t('common.personDeletedToast'), tone: 'success' });
      }
      setDeleteTarget(null);
    } catch (err) {
      pushToast({ title: err instanceof Error ? err.message : t('errors.saveFailed'), tone: 'error' });
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, deleting, profiles.length, t, pushToast]);

  const openNewDialog = React.useCallback(() => {
    setCreateError(null);
    setNewName('');
    setNewOpen(true);
  }, []);

  return {
    profiles,
    activeProfile,
    isLastProfile,
    switchingId,
    newOpen,
    newName,
    creating,
    createError,
    deleteTarget,
    deleting,
    setNewOpen,
    setNewName,
    setDeleteTarget,
    openNewDialog,
    getProfileDisplayName,
    handleActivate,
    handleCreate,
    handleConfirmDelete,
  };
}
