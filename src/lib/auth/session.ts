import crypto from 'node:crypto';
import type { SafeUser } from '@/types';
import { sessionsRepo, usersRepo } from '@/lib/db/repositories';
import {
  isStrictProductionSecretsMode,
  validateProductionSecret,
} from '@/lib/security/startup-check';
import {
  getRequestCookie,
  getRequestHeaders,
  queueDeleteCookie,
  queueResponseCookie,
} from '@/server/request-context';
import { isTrustedHttpsRequest } from '@/server/security-middleware';
import { getOrCreateLocalStudioUser, isDemoUser, isLocalAuthMode } from './mode';

export const SESSION_COOKIE_NAME = 'atelier_session';
const DEFAULT_SESSION_SECRET = 'atelier-cv-dev-session-secret-change-in-prod';
const SESSION_TTL_DAYS = 14;

export class AuthRequiredError extends Error {
  readonly statusCode = 401;
  constructor(message = 'Authentication required.') {
    super(message);
    this.name = 'AuthRequiredError';
  }
}

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (isStrictProductionSecretsMode()) {
    return validateProductionSecret('SESSION_SECRET', configured);
  }
  return configured || DEFAULT_SESSION_SECRET;
}

function shouldUseSecureCookie(): boolean {
  return isTrustedHttpsRequest(getRequestHeaders() ?? undefined);
}

function signTokenId(rawToken: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(rawToken)
    .digest('base64url');
}

export function packSignedSessionCookie(rawToken: string): string {
  return `${rawToken}.${signTokenId(rawToken)}`;
}

export function unpackSignedSessionCookie(cookieValue: string): string | null {
  const dotIdx = cookieValue.indexOf('.');
  if (dotIdx <= 0) return null;
  const rawToken = cookieValue.slice(0, dotIdx);
  const sig = cookieValue.slice(dotIdx + 1);
  if (!rawToken || !sig) return null;

  const expected = signTokenId(rawToken);
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  return rawToken;
}

export async function createUserSession(userId: string): Promise<{
  cookieName: string;
  cookieValue: string;
  expiresAt: string;
}> {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const session = sessionsRepo.create(userId, rawToken, SESSION_TTL_DAYS);
  const cookieValue = packSignedSessionCookie(rawToken);

  queueResponseCookie(SESSION_COOKIE_NAME, cookieValue, {
    httpOnly: true,
    sameSite: 'lax',
    secure: shouldUseSecureCookie(),
    path: '/',
    expires: new Date(session.expiresAt),
  });

  return {
    cookieName: SESSION_COOKIE_NAME,
    cookieValue,
    expiresAt: session.expiresAt,
  };
}

export async function clearUserSession(): Promise<void> {
  const existing = getRequestCookie(SESSION_COOKIE_NAME);
  if (existing) {
    const rawToken = unpackSignedSessionCookie(existing);
    if (rawToken) {
      sessionsRepo.deleteByRawToken(rawToken);
    }
  }
  queueDeleteCookie(SESSION_COOKIE_NAME, '/', shouldUseSecureCookie());
}

export async function getCurrentUser(): Promise<SafeUser | null> {
  const cookieValue = getRequestCookie(SESSION_COOKIE_NAME);
  if (cookieValue) {
    const rawToken = unpackSignedSessionCookie(cookieValue);
    if (rawToken) {
      const session = sessionsRepo.getValidByRawToken(rawToken);
      if (session) {
        const sessionUser = usersRepo.getById(session.userId);
        if (sessionUser) {
          if (isLocalAuthMode() && isDemoUser(sessionUser)) {
            sessionsRepo.deleteByRawToken(rawToken);
            queueDeleteCookie(SESSION_COOKIE_NAME, '/', shouldUseSecureCookie());
            return getOrCreateLocalStudioUser();
          }
          return sessionUser;
        }
      }
    }
  }

  if (isLocalAuthMode()) {
    return getOrCreateLocalStudioUser();
  }

  return null;
}
