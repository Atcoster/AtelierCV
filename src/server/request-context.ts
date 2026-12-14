import { AsyncLocalStorage } from 'node:async_hooks';

export interface CookieOptions {
  httpOnly?: boolean;
  sameSite?: 'lax' | 'strict' | 'none';
  secure?: boolean;
  path?: string;
  maxAge?: number;
  expires?: Date;
}

interface RequestContextState {
  reqHeaders: Headers;
  requestCookies: Map<string, string>;
  pendingSetCookies: string[];
  remoteAddress?: string;
}

const requestContextStorage = new AsyncLocalStorage<RequestContextState>();

function safeDecodeCookiePart(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/** Parses an HTTP Cookie header string into a decoded name-to-value map. */
export function parseCookieHeader(cookieHeader: string | null): Map<string, string> {
  const map = new Map<string, string>();
  if (!cookieHeader) return map;

  for (const segment of cookieHeader.split(';')) {
    const eqIndex = segment.indexOf('=');
    if (eqIndex <= 0) continue;

    const rawName = segment.slice(0, eqIndex).trim();
    if (!rawName) continue;

    const rawVal = segment.slice(eqIndex + 1).trim();
    const unquoted =
      rawVal.length >= 2 && rawVal.startsWith('"') && rawVal.endsWith('"')
        ? rawVal.slice(1, -1)
        : rawVal;

    map.set(safeDecodeCookiePart(rawName), safeDecodeCookiePart(unquoted));
  }

  return map;
}

function serializeSetCookie(name: string, value: string, options: CookieOptions = {}): string {
  const parts = [`${encodeURIComponent(name)}=${encodeURIComponent(value)}`];
  parts.push(`Path=${options.path ?? '/'}`);

  if (options.maxAge !== undefined && Number.isFinite(options.maxAge)) {
    parts.push(`Max-Age=${Math.floor(options.maxAge)}`);
  }
  if (options.expires) {
    parts.push(`Expires=${options.expires.toUTCString()}`);
  }
  if (options.httpOnly) {
    parts.push('HttpOnly');
  }
  if (options.secure) {
    parts.push('Secure');
  }
  if (options.sameSite) {
    const label =
      options.sameSite === 'strict'
        ? 'Strict'
        : options.sameSite === 'none'
          ? 'None'
          : 'Lax';
    parts.push(`SameSite=${label}`);
  }

  return parts.join('; ');
}

/** Runs an async or sync handler inside an isolated per-request AsyncLocalStorage context. */
export async function runWithRequestContext<T>(
  req: Request,
  fn: () => Promise<T> | T,
  meta?: { remoteAddress?: string },
): Promise<T> {
  const state: RequestContextState = {
    reqHeaders: new Headers(req.headers),
    requestCookies: parseCookieHeader(req.headers.get('cookie')),
    pendingSetCookies: [],
    remoteAddress: meta?.remoteAddress,
  };
  return requestContextStorage.run(state, fn);
}

/** Returns the active request's socket remote address when available. */
export function getRequestRemoteAddress(): string | undefined {
  return requestContextStorage.getStore()?.remoteAddress;
}

/** Returns the active request's Headers, or null outside a request context. */
export function getRequestHeaders(): Headers | null {
  return requestContextStorage.getStore()?.reqHeaders ?? null;
}

/** Reads a decoded request cookie value by name from the active request context. */
export function getRequestCookie(name: string): string | undefined {
  return requestContextStorage.getStore()?.requestCookies.get(name);
}

/** Queues a Set-Cookie header to be attached to the outgoing HTTP response. */
export function queueResponseCookie(
  name: string,
  value: string,
  options: CookieOptions = {},
): void {
  const store = requestContextStorage.getStore();
  if (!store) return;
  store.pendingSetCookies.push(serializeSetCookie(name, value, options));
}

/** Queues an immediate cookie deletion Set-Cookie header and clears it from request state. */
export function queueDeleteCookie(name: string, path = '/', secure?: boolean): void {
  const store = requestContextStorage.getStore();
  if (!store) return;
  store.requestCookies.delete(name);
  store.pendingSetCookies.push(
    serializeSetCookie(name, '', {
      path,
      maxAge: 0,
      expires: new Date(0),
      httpOnly: true,
      sameSite: 'lax',
      ...(secure ? { secure: true } : {}),
    }),
  );
}

/** Clones response headers when queued cookies exist so immutable Response objects never throw. */
export function applyQueuedCookies(res: Response): Response {
  const store = requestContextStorage.getStore();
  if (!store || store.pendingSetCookies.length === 0) {
    return res;
  }

  const queued = store.pendingSetCookies.splice(0, store.pendingSetCookies.length);
  const headers = new Headers(res.headers);
  for (const cookieHeader of queued) {
    headers.append('Set-Cookie', cookieHeader);
  }

  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}
