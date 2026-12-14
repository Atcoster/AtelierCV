import dns from 'node:dns/promises';
import net from 'node:net';
import { SsrfBlockedError } from './errors';
import { isPrivateOrReservedIp } from './ip-check';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata',
  'instance-data',
]);

export interface PinnedExternalTarget {
  url: URL;
  address: string;
  family: 4 | 6;
}

/**
 * Validates that a raw URL is a safe public HTTP/HTTPS target and resolves DNS once,
 * returning the verified public IP address so callers can pin TCP connections without TOCTOU.
 */
export async function assertSafeExternalUrlWithPin(rawUrl: string): Promise<PinnedExternalTarget> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new SsrfBlockedError('Invalid URL format.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new SsrfBlockedError('Only http and https URLs are permitted.');
  }

  if (parsed.username || parsed.password) {
    throw new SsrfBlockedError('URLs with embedded credentials are not permitted.');
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!hostname) {
    throw new SsrfBlockedError('URL hostname is required.');
  }

  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.localhost')
  ) {
    throw new SsrfBlockedError(`Blocked internal or metadata hostname: ${hostname}`);
  }

  const ipFamily = net.isIP(hostname);
  if (ipFamily === 4 || ipFamily === 6) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new SsrfBlockedError(`Blocked private or reserved IP address: ${hostname}`);
    }
    return { url: parsed, address: hostname, family: ipFamily };
  }

  let addresses: Array<{ address: string; family: number }>;
  try {
    addresses = await dns.lookup(hostname, { all: true, verbatim: true });
  } catch {
    throw new SsrfBlockedError(`Could not safely resolve hostname: ${hostname}`);
  }

  if (addresses.length === 0) {
    throw new SsrfBlockedError(`Hostname resolved to no addresses: ${hostname}`);
  }

  for (const record of addresses) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new SsrfBlockedError(
        `Hostname ${hostname} resolves to a private or reserved IP address.`,
      );
    }
  }

  const primary = addresses[0]!;
  return {
    url: parsed,
    address: primary.address,
    family: primary.family === 6 ? 6 : 4,
  };
}

/** Validates that a raw URL is a safe public HTTP/HTTPS target and resolves outside private/reserved IP ranges. */
export async function assertSafeExternalUrl(rawUrl: string): Promise<URL> {
  const pinned = await assertSafeExternalUrlWithPin(rawUrl);
  return pinned.url;
}
