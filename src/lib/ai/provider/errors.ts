import { PROVIDER_LABELS, type ExternalAiProvider } from './types';

export function formatConnectionError(
  provider: ExternalAiProvider,
  model: string,
  status: number,
): string {
  const label = PROVIDER_LABELS[provider];
  if (status === 401 || status === 403) {
    return `Invalid API key (HTTP ${status})`;
  }
  if (status === 429) {
    return `Quota / rate limit reached (HTTP 429)`;
  }
  if (status === 404) {
    return `Model "${model}" not found on ${label} (HTTP 404)`;
  }
  if (status === 400) {
    return `Request rejected for model "${model}" (HTTP 400)`;
  }
  if (status >= 500) {
    return `${label} service temporarily unavailable (HTTP ${status})`;
  }
  return `${label} returned HTTP ${status}`;
}

export async function extractProviderErrorDetail(
  res: Response,
  apiKey?: string,
): Promise<string | null> {
  try {
    const raw = (await res.text()).slice(0, 400).trim();
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { error?: { message?: unknown }; message?: unknown };
    const msg =
      typeof parsed.error?.message === 'string'
        ? parsed.error.message
        : typeof parsed.message === 'string'
          ? parsed.message
          : null;
    if (!msg) return null;
    let safe = msg.replace(/\s+/g, ' ').trim();
    if (apiKey && apiKey.length >= 6) {
      safe = safe.split(apiKey).join('[REDACTED]');
    }
    safe = safe.replace(/\b(?:sk-[A-Za-z0-9_-]{6,}|AIza[A-Za-z0-9_-]{6,})\b/g, '[REDACTED]');
    return safe.slice(0, 180) || null;
  } catch {
    return null;
  }
}
