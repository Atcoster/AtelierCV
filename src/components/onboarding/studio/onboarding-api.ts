import { CareerProfileSchema, type CareerProfile, type ProfileSummary } from '@/types';
import { hasSubstantialProfileData } from '../types';

export interface ProfilesListResponse {
  profiles?: ProfileSummary[];
  activeProfileId?: string | null;
}

export interface ProfileGetResponse {
  profile?: unknown;
  profileId?: string | null;
  profiles?: ProfileSummary[];
}

export async function fetchProfilesAndActive(): Promise<{
  profiles: ProfileSummary[];
  activeProfileId: string | null;
  masterProfile: CareerProfile | null;
}> {
  const [listRes, activeRes] = await Promise.all([
    fetch('/api/profiles').catch(() => null),
    fetch('/api/profile').catch(() => null),
  ]);

  const listData =
    listRes && listRes.ok
      ? ((await listRes.json().catch(() => null)) as ProfilesListResponse | null)
      : null;
  const activeData =
    activeRes && activeRes.ok
      ? ((await activeRes.json().catch(() => null)) as ProfileGetResponse | null)
      : null;

  const profiles = Array.isArray(listData?.profiles)
    ? listData.profiles
    : Array.isArray(activeData?.profiles)
      ? activeData.profiles
      : [];
  const activeProfileId =
    listData?.activeProfileId ??
    activeData?.profileId ??
    profiles.find((p) => p.isActive)?.id ??
    null;

  const parsedActive = activeData?.profile
    ? CareerProfileSchema.safeParse(activeData.profile)
    : null;
  const masterProfile =
    parsedActive && parsedActive.success && hasSubstantialProfileData(parsedActive.data)
      ? parsedActive.data
      : null;

  return { profiles, activeProfileId, masterProfile };
}

export async function putProfileToServer(
  profile: CareerProfile,
  profileId: string | null,
  fallbackError: string,
): Promise<{
  profile: CareerProfile;
  profileId: string | null;
  profiles?: ProfileSummary[];
}> {
  const query = profileId ? `?profileId=${encodeURIComponent(profileId)}` : '';
  const res = await fetch(`/api/profile${query}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || fallbackError);
  }
  const data = (await res.json()) as ProfileGetResponse;
  const parsed = CareerProfileSchema.safeParse(data.profile);
  return {
    profile: parsed.success ? parsed.data : profile,
    profileId: data.profileId ?? profileId,
    profiles: Array.isArray(data.profiles) ? data.profiles : undefined,
  };
}
