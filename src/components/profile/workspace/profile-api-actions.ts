import {
  CareerProfileSchema,
  type CareerProfile,
  type CareerProfileRecord,
  type ProfileSummary,
} from '@/types';

export type ProfileSaveStatus = 'saved' | 'saving' | 'dirty' | 'error';

export interface ProfileApiPayload {
  record?: CareerProfileRecord;
  profile?: CareerProfile;
  profileId?: string;
  label?: string;
  profiles?: ProfileSummary[];
  completenessScore?: number;
  diagnostics?: CareerProfile['diagnostics'];
  updatedAt?: string;
  activeProfileId?: string;
  error?: string;
}

export async function fetchActiveProfileRecord(
  fallbackError: string,
): Promise<ProfileApiPayload> {
  const res = await fetch('/api/profile');
  const data = (await res.json().catch(() => ({}))) as ProfileApiPayload;
  if (!res.ok) {
    throw new Error(data.error || fallbackError);
  }
  return data;
}

export async function saveActiveProfileRecord(
  targetId: string | null,
  profileToSave: CareerProfile,
  fallbackError: string,
): Promise<ProfileApiPayload> {
  const query = targetId ? `?profileId=${encodeURIComponent(targetId)}` : '';
  const res = await fetch(`/api/profile${query}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profileToSave),
  });
  const data = (await res.json().catch(() => ({}))) as ProfileApiPayload;
  if (!res.ok) {
    throw new Error(data.error || fallbackError);
  }
  return data;
}

export async function createPersonProfile(
  label: string,
  fallbackError: string,
): Promise<ProfileApiPayload> {
  const res = await fetch('/api/profiles', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ label, activate: true }),
  });
  const data = (await res.json().catch(() => ({}))) as ProfileApiPayload;
  if (!res.ok) {
    throw new Error(data.error || fallbackError);
  }
  return data;
}

export async function renamePersonProfile(
  profileId: string,
  label: string,
  fallbackError: string,
): Promise<ProfileApiPayload> {
  const res = await fetch(`/api/profiles/${profileId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ label }),
  });
  const data = (await res.json().catch(() => ({}))) as ProfileApiPayload;
  if (!res.ok) {
    throw new Error(data.error || fallbackError);
  }
  return data;
}

export async function clearOrDeletePersonProfile(
  profileId: string,
  isLastProfile: boolean,
  fallbackError: string,
): Promise<ProfileApiPayload> {
  const encodedId = encodeURIComponent(profileId);
  const res = isLastProfile
    ? await fetch(`/api/profiles/${encodedId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: '', profile: CareerProfileSchema.parse({}) }),
      })
    : await fetch(`/api/profiles/${encodedId}`, { method: 'DELETE' });

  const data = (await res.json().catch(() => ({}))) as ProfileApiPayload;
  if (!res.ok) {
    throw new Error(data.error || fallbackError);
  }
  return data;
}
