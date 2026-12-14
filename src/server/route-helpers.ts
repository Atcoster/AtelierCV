import type { z } from 'zod';
import type { SafeUser } from '@/types';
import { getCurrentUser } from '@/lib/auth';
import { buildPrintOriginCandidates } from '@/lib/export';
import { checkRateLimit, type RateLimitOptions } from '@/lib/security';
import { applyQueuedCookies, getRequestRemoteAddress } from '@/server/request-context';

/** Serializes a JSON success Response and attaches any queued response cookies. */
export function jsonOk<T>(data: T, status = 200, headers?: HeadersInit): Response {
  return applyQueuedCookies(Response.json(data, { status, headers }));
}

/** Serializes a JSON error Response and attaches any queued response cookies. */
export function jsonError(
  error: string,
  code: string,
  status = 400,
  details?: unknown,
  headers?: HeadersInit,
): Response {
  return applyQueuedCookies(
    Response.json(
      {
        error,
        code,
        ...(details !== undefined ? { details } : {}),
      },
      { status, headers },
    ),
  );
}

/** Resolves the client IP respecting configured TRUST_PROXY_HOPS. */
export function getClientIp(req: Request): string {
  const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS || '0');
  if (!Number.isFinite(trustProxyHops) || trustProxyHops <= 0) {
    return getRequestRemoteAddress()?.trim() || 'local';
  }
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const hops = forwarded
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
    if (hops.length > 0) {
      const idx = Math.max(0, hops.length - Math.floor(trustProxyHops));
      return hops[idx] || 'local';
    }
  }
  return req.headers.get('x-real-ip')?.trim() || 'local';
}

/** Enforces in-memory sliding-window rate limits, returning a 429 Response if exceeded. */
export function enforceRateLimit(key: string, options: RateLimitOptions): Response | null {
  const res = checkRateLimit(key, options);
  if (!res.allowed) {
    return jsonError(
      `Too many requests. Please retry in ${res.retryAfterSeconds} seconds.`,
      'RATE_LIMITED',
      429,
      undefined,
      { 'Retry-After': String(res.retryAfterSeconds) },
    );
  }
  return null;
}

/** Guards a route handler behind an authenticated studio session. */
export async function withAuth(
  handler: (user: SafeUser) => Promise<Response> | Response,
): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError('Authentication required.', 'UNAUTHORIZED', 401);
  }
  return handler(user);
}

/** Parses and Zod-validates a JSON request body, enforcing `application/json`. */
export async function parseJsonBody<T>(
  req: Request,
  schema: z.ZodType<T>,
): Promise<{ ok: true; data: T } | { ok: false; response: Response }> {
  const contentType = req.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (!contentType || (contentType !== 'application/json' && !contentType.endsWith('+json'))) {
    return {
      ok: false,
      response: jsonError(
        'Content-Type must be application/json.',
        'UNSUPPORTED_MEDIA_TYPE',
        415,
      ),
    };
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return {
      ok: false,
      response: jsonError('Invalid JSON request body.', 'INVALID_JSON', 400),
    };
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      response: jsonError(
        'Validation failed.',
        'VALIDATION_ERROR',
        400,
        parsed.error.flatten(),
      ),
    };
  }

  return { ok: true, data: parsed.data };
}

/** Sanitizes a document title into a safe Content-Disposition download filename. */
export function sanitizeDownloadFilename(name: string, ext: string): string {
  const base = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._ -]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80)
    .replace(/^-|-$/g, '');
  return `${base || 'atelier-cv-document'}.${ext}`;
}

/** Resolves trusted server-configured loopback origins for Playwright PDF rendering. */
export function resolveInternalPrintOrigins(_req?: Request): string[] {
  return buildPrintOriginCandidates();
}
