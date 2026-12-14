const GENERIC_STUDIO_NAMES = new Set([
  'local studio',
  'local',
  'user',
  'guest',
  'invitado',
  'gast',
  'invité',
]);

/**
 * Returns true when a name is blank or an internal/placeholder studio identity label.
 */
export function isGenericStudioName(
  raw: string | undefined | null,
  localBadgeLabel?: string,
): boolean {
  const trimmed = raw?.trim().toLowerCase() ?? '';
  if (!trimmed) return true;
  if (GENERIC_STUDIO_NAMES.has(trimmed)) return true;
  if (localBadgeLabel && trimmed === localBadgeLabel.trim().toLowerCase()) return true;
  return false;
}

export interface StudioGreetingOptions {
  activeProfileName?: string;
  latestCvName?: string;
  accountName?: string;
  localBadgeLabel?: string;
  isDemo?: boolean;
}

/**
 * Resolves the person's first name for the dashboard greeting in priority order:
 * active profile -> most recent non-demo CV owner -> authenticated account name.
 */
export function resolveStudioGreetingName({
  activeProfileName,
  latestCvName,
  accountName,
  localBadgeLabel,
  isDemo = false,
}: StudioGreetingOptions): string | null {
  const candidates = [activeProfileName, latestCvName, accountName];
  for (const candidate of candidates) {
    const clean = candidate?.trim();
    if (!clean) continue;
    if (isGenericStudioName(clean, localBadgeLabel)) continue;
    if (!isDemo && clean.toLowerCase() === 'elena vance') continue;
    return clean.split(/\s+/)[0] || null;
  }
  return null;
}
