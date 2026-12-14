import crypto from 'node:crypto';
import {
  isStrictProductionSecretsMode,
  validateProductionSecret,
} from '@/lib/security/startup-check';

const DEFAULT_PRINT_SECRET = 'atelier-cv-dev-print-secret-change-in-prod';

export type PrintResourceType = 'cv' | 'cover-letter' | 'avatar';

export interface PrintTokenPayload {
  resourceType: PrintResourceType;
  resourceId: string;
  userId: string;
  exp: number;
}

function getPrintSecret(): string {
  const configured = process.env.PRINT_TOKEN_SECRET?.trim();
  if (isStrictProductionSecretsMode()) {
    return validateProductionSecret('PRINT_TOKEN_SECRET', configured);
  }
  return configured || process.env.SESSION_SECRET?.trim() || DEFAULT_PRINT_SECRET;
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', getPrintSecret())
    .update(encodedPayload)
    .digest('base64url');
}

export function createPrintToken(
  params: {
    resourceType: PrintResourceType;
    resourceId: string;
    userId: string;
  },
  ttlSeconds = 120,
): string {
  const payload: PrintTokenPayload = {
    resourceType: params.resourceType,
    resourceId: params.resourceId,
    userId: params.userId,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signPayload(encodedPayload);
  return `${encodedPayload}.${sig}`;
}

export function verifyPrintToken(
  token: string,
  expected?: {
    resourceType?: PrintResourceType;
    resourceId?: string;
  },
): PrintTokenPayload | null {
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;

  const encodedPayload = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = signPayload(encodedPayload);
  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    ) as Partial<PrintTokenPayload>;

    if (
      (parsed.resourceType !== 'cv' &&
        parsed.resourceType !== 'cover-letter' &&
        parsed.resourceType !== 'avatar') ||
      typeof parsed.resourceId !== 'string' ||
      typeof parsed.userId !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }

    if (parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    if (expected?.resourceType && parsed.resourceType !== expected.resourceType) {
      return null;
    }
    if (expected?.resourceId && parsed.resourceId !== expected.resourceId) {
      return null;
    }

    return parsed as PrintTokenPayload;
  } catch {
    return null;
  }
}
