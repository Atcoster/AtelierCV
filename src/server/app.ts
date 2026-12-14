import fs from 'node:fs';
import path from 'node:path';
import { type Context, Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { compress } from 'hono/compress';
import { getConnInfo } from '@hono/node-server/conninfo';
import { serveStatic } from '@hono/node-server/serve-static';
import { logger } from '@/lib/security';
import { applyQueuedCookies, runWithRequestContext } from '@/server/request-context';
import { mountApiRoutes } from '@/server/routes/mount-api';
import { createCsrfMiddleware, isTrustedHttpsRequest } from '@/server/security-middleware';

const LARGE_BODY_LIMIT_BYTES = 26 * 1024 * 1024;
const DEFAULT_BODY_LIMIT_BYTES = 2 * 1024 * 1024;

function isLargeBodyApiPath(reqPath: string): boolean {
  return (
    reqPath.startsWith('/api/assets/') ||
    reqPath.startsWith('/api/import/') ||
    reqPath === '/api/templates/custom' ||
    reqPath.startsWith('/api/templates/custom/')
  );
}

function isHttpsRequest(c: Context): boolean {
  return isTrustedHttpsRequest(c.req.raw.headers, c.req.url);
}

function resolveRemoteAddress(c: Context): string | undefined {
  try {
    return getConnInfo(c)?.remote?.address;
  } catch {
    return undefined;
  }
}

function buildSecurityHeaders(isProd: boolean, includeHsts: boolean): Array<[string, string]> {
  const cspDirectives = [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "style-src 'self' 'unsafe-inline'",
    isProd
      ? "script-src 'self'"
      : "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    isProd ? "connect-src 'self'" : "connect-src 'self' ws: wss:",
  ].join('; ');

  const headers: Array<[string, string]> = [
    ['X-Frame-Options', 'DENY'],
    ['X-Content-Type-Options', 'nosniff'],
    ['Referrer-Policy', 'strict-origin-when-cross-origin'],
    ['Permissions-Policy', 'camera=(), microphone=(), geolocation=(), interest-cohort=()'],
    ['Content-Security-Policy', cspDirectives],
  ];

  if (isProd && includeHsts) {
    headers.push(['Strict-Transport-Security', 'max-age=31536000; includeSubDomains']);
  }

  return headers;
}

const largeBodyLimitMiddleware = bodyLimit({
  maxSize: LARGE_BODY_LIMIT_BYTES,
  onError: (c) =>
    c.json(
      { error: 'Request payload exceeds the 26 MB limit.', code: 'PAYLOAD_TOO_LARGE' },
      413,
    ),
});

const defaultBodyLimitMiddleware = bodyLimit({
  maxSize: DEFAULT_BODY_LIMIT_BYTES,
  onError: (c) =>
    c.json(
      { error: 'Request payload exceeds the 2 MB limit.', code: 'PAYLOAD_TOO_LARGE' },
      413,
    ),
});

/** Creates the Hono application without binding a port so tests can call app.request() directly. */
export function createApp(): Hono {
  const app = new Hono();

  app.use('*', compress());

  app.use('*', async (c, next) => {
    await next();
    const isProd = process.env.NODE_ENV === 'production';
    const securityHeaders = buildSecurityHeaders(isProd, isHttpsRequest(c));
    const clonedHeaders = new Headers(c.res.headers);
    let mutated = false;

    for (const [key, value] of securityHeaders) {
      try {
        c.res.headers.set(key, value);
      } catch {
        clonedHeaders.set(key, value);
        mutated = true;
      }
    }

    if (mutated) {
      c.res = new Response(c.res.body, {
        status: c.res.status,
        statusText: c.res.statusText,
        headers: clonedHeaders,
      });
    }
  });

  app.use('/api/*', createCsrfMiddleware());

  app.use('/api/*', async (c, next) => {
    const limitMiddleware = isLargeBodyApiPath(c.req.path)
      ? largeBodyLimitMiddleware
      : defaultBodyLimitMiddleware;
    return limitMiddleware(c, next);
  });

  app.use('/api/*', async (c, next) => {
    const remoteAddress = resolveRemoteAddress(c);
    await runWithRequestContext(
      c.req.raw,
      async () => {
        await next();
        if (c.res) {
          c.res = applyQueuedCookies(c.res);
        }
      },
      { remoteAddress },
    );
  });

  mountApiRoutes(app);

  app.all('/api/*', (c) => {
    return c.json({ error: 'API route not found.', code: 'NOT_FOUND' }, 404);
  });

  app.onError((err, c) => {
    logger.error('Unhandled Hono request error', {
      path: c.req.path,
      method: c.req.method,
      error: err instanceof Error ? err.message : 'Unknown error',
    });
    return c.json({ error: 'Internal server error.', code: 'INTERNAL_ERROR' }, 500);
  });

  const configuredClientDir = process.env.ATELIER_CLIENT_DIST_DIR?.trim();
  const clientDistDir = configuredClientDir
    ? path.resolve(configuredClientDir)
    : path.resolve(process.cwd(), 'dist', 'client');
  if (process.env.NODE_ENV === 'production' && fs.existsSync(clientDistDir)) {
    app.use('/assets/*', async (c, next) => {
      await next();
      if (c.res.ok) {
        c.res.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      }
    });

    const serveIndexHtml = serveStatic({ root: clientDistDir, path: 'index.html' });

    app.use('*', serveStatic({ root: clientDistDir }));

    app.get('*', async (c, next) => {
      if (c.req.path.startsWith('/api/')) {
        return next();
      }
      return serveIndexHtml(c, next);
    });
  }

  return app;
}
