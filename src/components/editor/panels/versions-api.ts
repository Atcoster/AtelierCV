import type { CVDocument, CVVersion } from '@/types';

export async function fetchCvVersions(
  cvId: string,
  fallbackError: string,
): Promise<CVVersion[]> {
  const res = await fetch(`/api/cvs/${cvId}/versions`);
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || fallbackError);
  }
  const data = (await res.json()) as { versions?: CVVersion[] };
  return data.versions ?? [];
}

export async function createCvSnapshot(
  cvId: string,
  label: string,
  fallbackError: string,
): Promise<CVVersion> {
  const res = await fetch(`/api/cvs/${cvId}/versions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ label }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    version?: CVVersion;
  };
  if (!res.ok || !data.version) {
    throw new Error(data.error || fallbackError);
  }
  return data.version;
}

export async function restoreCvSnapshot(
  cvId: string,
  versionId: string,
  fallbackError: string,
): Promise<CVDocument> {
  const res = await fetch(`/api/cvs/${cvId}/versions/${versionId}/restore`, {
    method: 'POST',
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    cv?: CVDocument;
  };
  if (!res.ok || !data.cv) {
    throw new Error(data.error || fallbackError);
  }
  return data.cv;
}

export async function syncCvWithProfile(
  cvId: string,
  direction: 'profile-to-cv' | 'cv-to-profile',
  sections: string[],
  fallbackError: string,
): Promise<CVDocument> {
  const res = await fetch(`/api/cvs/${cvId}/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ direction, sections }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    cv?: CVDocument;
  };
  if (!res.ok || !data.cv) {
    throw new Error(data.error || fallbackError);
  }
  return data.cv;
}
