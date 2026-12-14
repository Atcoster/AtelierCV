import { CareerProfileSchema, type CareerProfile, type ProfileSummary } from '@/types';
import type { ImportReconciliationDecision } from './import-reconciliation-state';

interface ProfileApiResponse {
  record?: { id?: string; label?: string; profile?: unknown };
  profile?: unknown;
  profileId?: string;
  label?: string;
  profiles?: ProfileSummary[];
  error?: string;
}

export interface ApplyReconciledImportInput {
  decision: ImportReconciliationDecision;
  activeProfile: CareerProfile | null;
  activeProfileId: string | null;
  isDirty: boolean;
  fallbackLabel: string;
}

export interface ApplyReconciledImportResult {
  profile: CareerProfile;
  profileId: string | null;
  profiles?: ProfileSummary[];
  label: string;
  action: 'created' | 'switched' | 'updated';
}

function parseProfileResponse(data: ProfileApiResponse | null, fallback: CareerProfile): CareerProfile {
  const parsed = CareerProfileSchema.safeParse(data?.record?.profile ?? data?.profile);
  return parsed.success ? parsed.data : fallback;
}

async function postJson(url: string, method: 'POST' | 'PUT' | 'PATCH', body?: unknown, fallbackErr = 'Could not save Career Profile.'): Promise<ProfileApiResponse> {
  const res = await fetch(url, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json().catch(() => ({}))) as ProfileApiResponse;
  if (!res.ok) throw new Error(data.error || fallbackErr);
  return data;
}

export async function fetchProfileById(profileId: string): Promise<CareerProfile | null> {
  try {
    const res = await fetch(`/api/profile?profileId=${encodeURIComponent(profileId)}`);
    if (!res.ok) return null;
    const data = (await res.json().catch(() => ({}))) as ProfileApiResponse;
    const parsed = CareerProfileSchema.safeParse(data.record?.profile ?? data.profile);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function flushDirtyProfile(profile: CareerProfile, profileId: string | null): Promise<void> {
  const query = profileId ? `?profileId=${encodeURIComponent(profileId)}` : '';
  await postJson(`/api/profile${query}`, 'PUT', profile);
}

export async function applyReconciledImport({
  decision, activeProfile, activeProfileId, isDirty, fallbackLabel,
}: ApplyReconciledImportInput): Promise<ApplyReconciledImportResult> {
  if (isDirty && activeProfile && (decision.mode === 'new-profile' || decision.switchedFromActive)) {
    await flushDirtyProfile(activeProfile, activeProfileId);
  }
  const incomingName = decision.incomingProfile.personalDetails.fullName.trim();

  if (decision.mode === 'new-profile') {
    const label = incomingName || fallbackLabel;
    const data = await postJson('/api/profiles', 'POST', { label, profile: decision.incomingProfile, activate: true });
    return {
      profile: parseProfileResponse(data, decision.incomingProfile),
      profileId: data.profileId ?? data.record?.id ?? null,
      profiles: Array.isArray(data.profiles) ? data.profiles : undefined,
      label: data.label?.trim() || label,
      action: 'created',
    };
  }

  if (decision.switchedFromActive && decision.targetProfileId) {
    const targetId = decision.targetProfileId;
    const putData = await postJson(`/api/profile?profileId=${encodeURIComponent(targetId)}`, 'PUT', decision.mergedProfile);
    const actData = await postJson(`/api/profiles/${encodeURIComponent(targetId)}/activate`, 'POST', undefined, 'Could not switch profile.');
    return {
      profile: parseProfileResponse(actData, parseProfileResponse(putData, decision.mergedProfile)),
      profileId: actData.profileId ?? targetId,
      profiles: Array.isArray(actData.profiles) ? actData.profiles : Array.isArray(putData.profiles) ? putData.profiles : undefined,
      label: actData.label?.trim() || decision.targetPersonLabel,
      action: 'switched',
    };
  }

  if (
    activeProfileId &&
    incomingName &&
    ((decision.mode === 'replace' && decision.isDifferentPerson) ||
      !activeProfile?.personalDetails.fullName.trim())
  ) {
    const data = await postJson(`/api/profiles/${encodeURIComponent(activeProfileId)}`, 'PATCH', {
      label: incomingName,
      profile: decision.mergedProfile,
    });
    return {
      profile: parseProfileResponse(data, decision.mergedProfile),
      profileId: activeProfileId,
      profiles: Array.isArray(data.profiles) ? data.profiles : undefined,
      label: data.record?.label?.trim() || incomingName,
      action: 'updated',
    };
  }

  const query = activeProfileId ? `?profileId=${encodeURIComponent(activeProfileId)}` : '';
  const data = await postJson(`/api/profile${query}`, 'PUT', decision.mergedProfile);
  return {
    profile: parseProfileResponse(data, decision.mergedProfile),
    profileId: data.profileId ?? activeProfileId,
    profiles: Array.isArray(data.profiles) ? data.profiles : undefined,
    label: data.label?.trim() || decision.targetPersonLabel,
    action: 'updated',
  };
}
