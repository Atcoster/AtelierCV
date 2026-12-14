import type { Context, Next } from 'hono';

const SAFE_HTTP_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function getTrustProxyHops(): number {
  const parsed = Number(process.env.TRUST_PROXY_HOPS || '0');
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
}

/**
 * Determines whether a request arrived over HTTPS, honoring `x-forwarded-proto`
 * only when `TRUST_PROXY_HOPS > 0`.
 */
export function isTrustedHttpsRequest(headers: Headers | undefined, requestUrl?: string): boolean {
  if (process.env.APP_URL?.trim().toLowerCase().startsWith('https://')) {
    return true;
  }
  if (getTrustProxyHops() > 0 && headers) {
    const forwardedProto = headers
      .get('x-forwarded-proto')
      ?.split(',')[0]
      ?.trim()
      .toLowerCase();
    if (forwardedProto === 'https') {
      return true;
    }
  }
  return Boolean(requestUrl && requestUrl.toLowerCase().startsWith('https://'));
}

function resolveAllowedOrigins(c: Context): Set<string> {
  const allowed = new Set<string>();
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl) {
    try {
      allowed.add(new URL(appUrl).origin);
    } catch {
      // Ignore malformed APP_URL
    }
  }

  const hostHeader = c.req.header('host')?.trim();
  if (hostHeader) {
    allowed.add(`http://${hostHeader}`);
    allowed.add(`https://${hostHeader}`);
  }

  try {
    allowed.add(new URL(c.req.url).origin);
  } catch {
    // Ignore unparseable request URL
  }

  if (process.env.NODE_ENV !== 'production') {
    allowed.add('http://localhost:3000');
    allowed.add('http://127.0.0.1:3000');
  }

  return allowed;
}

/**
 * Rejects cross-site mutating API requests via `Sec-Fetch-Site` and `Origin` verification
 * so external browser tabs cannot issue drive-by CSRF attacks against localhost or cookies.
 */
export function createCsrfMiddleware() {
  return async (c: Context, next: Next) => {
    if (SAFE_HTTP_METHODS.has(c.req.method.toUpperCase())) {
      return next();
    }

    const fetchSite = c.req.header('sec-fetch-site')?.trim().toLowerCase();
    if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
      return c.json({ error: 'Cross-site request blocked.', code: 'CSRF_REJECTED' }, 403);
    }

    const originHeader = c.req.header('origin')?.trim();
    if (originHeader) {
      let parsedOrigin: string | null = null;
      try {
        parsedOrigin = new URL(originHeader).origin;
      } catch {
        parsedOrigin = null;
      }
      const allowedOrigins = resolveAllowedOrigins(c);
      if (!parsedOrigin || !allowedOrigins.has(parsedOrigin)) {
        return c.json({ error: 'Cross-origin request blocked.', code: 'CSRF_REJECTED' }, 403);
      }
    }

    return next();
  };
}
