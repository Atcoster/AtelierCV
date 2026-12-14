const STORAGE_KEY = 'ateliercv:tools:interview-practice:v1';
const MAX_ENTRIES = 100;

function getStorage(isDemo: boolean): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return isDemo ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}

const scopePrefix = (userId: string, profileId: string) => `${userId || 'local'}:${profileId || 'default'}:`;

function readEntries(storage: Storage | null): string[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string' && x.length > 0) : [];
  } catch {
    return [];
  }
}

function writeEntries(storage: Storage | null, entries: string[]): void {
  if (!storage) return;
  try {
    const bounded = entries.length > MAX_ENTRIES ? entries.slice(entries.length - MAX_ENTRIES) : entries;
    storage.setItem(STORAGE_KEY, JSON.stringify(bounded));
  } catch {
    // Ignore storage quota or restricted-mode errors
  }
}

/** Computes a non-PII FNV-1a 32-bit hex identifier scoped by user and active profile. */
export function computePracticeEntryId(userId: string, profileId: string, role: string, company: string, question: string): string {
  const input = `${role.trim().toLowerCase()}|${company.trim().toLowerCase()}|${question.slice(0, 80).trim().toLowerCase()}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `${scopePrefix(userId, profileId)}${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

export function readPracticedSet(isDemo: boolean, userId: string, profileId: string): Set<string> {
  const prefix = scopePrefix(userId, profileId);
  return new Set(readEntries(getStorage(isDemo)).filter((id) => id.startsWith(prefix)));
}

export function togglePracticedEntry(isDemo: boolean, entryId: string): boolean {
  const storage = getStorage(isDemo);
  const entries = readEntries(storage);
  const exists = entries.includes(entryId);
  writeEntries(storage, exists ? entries.filter((id) => id !== entryId) : [...entries, entryId]);
  return !exists;
}

export function clearPracticedForScope(isDemo: boolean, userId: string, profileId: string): void {
  const storage = getStorage(isDemo);
  const prefix = scopePrefix(userId, profileId);
  writeEntries(storage, readEntries(storage).filter((id) => !id.startsWith(prefix)));
}
