import fs from 'node:fs';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { getAuthMode, isLocalAuthMode } from '@/lib/auth';
import { closeDb } from '@/lib/db/client';
import { logger } from '@/lib/security';
import { assertProductionSecretsConfigured } from '@/lib/security/startup-check';
import { createApp } from '@/server/app';

/** Loads .env.local and .env without overriding already-set process environment variables. */
export function loadLocalEnv(): void {
  if (typeof process.loadEnvFile !== 'function') return;

  for (const filename of ['.env.local', '.env']) {
    const filePath = path.resolve(process.cwd(), filename);
    if (!fs.existsSync(filePath)) continue;
    try {
      process.loadEnvFile(filePath);
    } catch (err) {
      logger.warn('Failed to load local env file', {
        file: filename,
        reason: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }
}

export interface RunningAtelierServer {
  port: number;
  hostname: string;
  close: () => Promise<void>;
}

/** Boots the Hono API + SPA server after validating configuration and returns a shutdown handle. */
export function startServer(): Promise<RunningAtelierServer> {
  const isEmbedded = process.env.ATELIER_EMBEDDED_SERVER === 'true';
  if (!isEmbedded) {
    loadLocalEnv();
  }
  assertProductionSecretsConfigured();

  const rawPort = isEmbedded
    ? process.env.PORT || '3000'
    : process.env.API_PORT || process.env.PORT || '3000';
  const parsedPort = Number(rawPort);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 3000;
  const hostname = process.env.HOST || process.env.HOSTNAME || '0.0.0.0';
  const normalizedHost = hostname.trim().toLowerCase();
  const isLoopbackHost =
    normalizedHost === '127.0.0.1' ||
    normalizedHost === 'localhost' ||
    normalizedHost === '::1';

  if (
    process.env.NODE_ENV === 'production' &&
    isLocalAuthMode() &&
    !isLoopbackHost &&
    process.env.ALLOW_UNAUTHENTICATED_LAN_LOCAL !== 'true'
  ) {
    const message =
      'Refusing to start production server with AUTH_MODE=local on a non-loopback host. Set AUTH_MODE=accounts or bind HOST=127.0.0.1 (or explicitly set ALLOW_UNAUTHENTICATED_LAN_LOCAL=true).';
    logger.error(message, { hostname, port, authMode: getAuthMode() });
    throw new Error(message);
  }

  const app = createApp();

  return new Promise((resolve, reject) => {
    const server = serve(
      {
        fetch: app.fetch,
        hostname,
        port,
      },
      (info) => {
        logger.info('AtelierCV server listening', {
          hostname,
          port: info.port,
          env: process.env.NODE_ENV || 'development',
          authMode: getAuthMode(),
        });
        resolve({
          port: info.port,
          hostname,
          close: () =>
            new Promise<void>((res) => {
              server.close(() => {
                closeDb();
                res();
              });
            }),
        });
      },
    );
    server.once('error', reject);
  });
}

if (process.env.ATELIER_EMBEDDED_SERVER !== 'true') {
  void startServer();
}
