import net from 'node:net';
import { isLocalAuthMode } from '@/lib/auth/mode';
import type { LocalLlmPreset } from '@/types';

export const LOCAL_LLM_DEFAULT_URLS: Record<LocalLlmPreset, string> = {
  ollama: 'http://localhost:11434',
  lmstudio: 'http://localhost:1234/v1',
  llamacpp: 'http://localhost:8080/v1',
  custom: 'http://localhost:11434/v1',
};

const BLOCKED_METADATA_HOSTS = new Set([
  'metadata.google.internal',
  'metadata',
  'instance-data',
  '100.100.100.200',
]);
const MDNS_LOCAL_RE =
  /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.local$/;
const LOOPBACK_HOSTS = new Set(['localhost', 'host.docker.internal', '::1', '0:0:0:0:0:0:0:1']);

function isAllowedHost(host: string): { ok: true } | { ok: false; error: string } {
  if (BLOCKED_METADATA_HOSTS.has(host)) {
    return { ok: false, error: `Blocked metadata or reserved hostname: ${host}` };
  }
  if (host.startsWith('fe80:')) {
    return { ok: false, error: 'Link-local IPv6 addresses (fe80::*) are not permitted.' };
  }

  if (net.isIPv4(host)) {
    const octets = host.split('.').map(Number);
    const [a, b, c, d] = octets as [number, number, number, number];
    if (a === 169 && b === 254) {
      return { ok: false, error: 'Link-local / cloud metadata IP (169.254.*) is blocked.' };
    }
    if (a === 100 && b === 100 && c === 100 && d === 200) {
      return { ok: false, error: 'Cloud metadata IP (100.100.100.200) is blocked.' };
    }
    const isLoopback = a === 127 && b === 0 && c === 0 && d === 1;
    const isRfc1918 = a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
    return isLoopback || isRfc1918
      ? { ok: true }
      : { ok: false, error: 'Public or non-private IPv4 addresses are not permitted.' };
  }

  if (LOOPBACK_HOSTS.has(host) || MDNS_LOCAL_RE.test(host)) {
    return { ok: true };
  }

  return {
    ok: false,
    error:
      'Local LLM URL must target localhost, 127.0.0.1, ::1, host.docker.internal, a .local host, or an RFC1918 LAN IP.',
  };
}

function getConfiguredAllowedHosts(): Set<string> | null {
  const raw = process.env.LOCAL_LLM_ALLOWED_HOSTS?.trim();
  if (!raw) return null;
  const entries = raw
    .split(',')
    .map((entry) => entry.trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, ''))
    .filter(Boolean);
  return entries.length > 0 ? new Set(entries) : null;
}

/**
 * Validates and normalizes a local LLM base URL, permitting only loopback,
 * mDNS `.local`, or RFC1918 private LAN HTTP(S) endpoints when enabled.
 */
export function validateLocalLlmBaseUrl(
  rawUrl: string,
): { ok: true; normalizedUrl: string } | { ok: false; error: string } {
  const allowFlag = process.env.ALLOW_LOCAL_LLM?.trim().toLowerCase();
  if (allowFlag === 'false') {
    return {
      ok: false,
      error: 'Local LLM endpoints are disabled by server configuration (ALLOW_LOCAL_LLM=false).',
    };
  }
  if (!isLocalAuthMode()) {
    if (allowFlag !== 'true') {
      return {
        ok: false,
        error:
          'Local LLM endpoints are disabled by default in multi-user mode. Set ALLOW_LOCAL_LLM=true and LOCAL_LLM_ALLOWED_HOSTS to enable.',
      };
    }
    if (!getConfiguredAllowedHosts()) {
      return {
        ok: false,
        error:
          'LOCAL_LLM_ALLOWED_HOSTS must be configured when enabling local LLM endpoints in multi-user mode.',
      };
    }
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) return { ok: false, error: 'Local LLM base URL is required.' };

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Invalid local LLM base URL format.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only http:// and https:// URLs are permitted.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'URLs with embedded credentials are not permitted.' };
  }
  if (parsed.search || parsed.hash) {
    return { ok: false, error: 'Local LLM base URL must not contain query strings or fragments.' };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '');
  if (!host) return { ok: false, error: 'Local LLM base URL hostname is required.' };

  const hostCheck = isAllowedHost(host);
  if (!hostCheck.ok) return hostCheck;

  const allowedHosts = getConfiguredAllowedHosts();
  if (allowedHosts && !allowedHosts.has(host)) {
    return {
      ok: false,
      error: `Local LLM host "${host}" is not permitted by LOCAL_LLM_ALLOWED_HOSTS.`,
    };
  }

  return { ok: true, normalizedUrl: `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}` };
}
