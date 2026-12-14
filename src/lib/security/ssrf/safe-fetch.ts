import { SsrfBlockedError } from './errors';
import { requestWithPinnedIp } from './pinned-fetch';
import { assertSafeExternalUrlWithPin } from './url-guard';

export interface SafeExternalFetchOptions {
  timeoutMs?: number;
  maxBytes?: number;
  headers?: Record<string, string>;
}

export interface SafeExternalFetchResponse {
  url: string;
  status: number;
  ok: boolean;
  headers: Headers;
  body: Buffer;
  text: string;
}

const DEFAULT_FETCH_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECT_HOPS = 3;

/**
 * Fetches an external HTTP/HTTPS URL with per-hop SSRF validation on manual redirects,
 * IP-pinned TCP connections (preventing DNS-rebinding TOCTOU), and strict size caps.
 */
export async function fetchExternalSafe(
  rawUrl: string,
  options?: SafeExternalFetchOptions,
): Promise<SafeExternalFetchResponse> {
  const timeoutMs = options?.timeoutMs ?? DEFAULT_FETCH_TIMEOUT_MS;
  const maxBytes = options?.maxBytes ?? DEFAULT_MAX_RESPONSE_BYTES;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let currentUrl = rawUrl;
    for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop += 1) {
      const target = await assertSafeExternalUrlWithPin(currentUrl);
      const response = await requestWithPinnedIp(target, {
        headers: options?.headers,
        signal: controller.signal,
        maxBytes,
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          throw new SsrfBlockedError(
            `External redirect (${response.status}) missing Location header.`,
          );
        }
        if (hop === MAX_REDIRECT_HOPS) {
          throw new SsrfBlockedError(
            `External URL exceeded maximum of ${MAX_REDIRECT_HOPS} redirects.`,
          );
        }
        currentUrl = new URL(location, target.url).toString();
        continue;
      }

      return {
        url: target.url.toString(),
        status: response.status,
        ok: response.status >= 200 && response.status < 300,
        headers: response.headers,
        body: response.body,
        text: response.body.toString('utf8'),
      };
    }

    throw new SsrfBlockedError('External URL redirect resolution failed.');
  } finally {
    clearTimeout(timer);
  }
}
