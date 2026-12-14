import crypto from 'node:crypto';
import {
  isStrictProductionSecretsMode,
  validateProductionSecret,
} from '@/lib/security/startup-check';

const DEFAULT_DEV_KEY_SEED = 'atelier-cv-dev-only-encryption-key-change-in-prod';
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 } as const;

function getRawEncryptionSecret(): string {
  const configured = process.env.APP_ENCRYPTION_KEY?.trim();
  if (isStrictProductionSecretsMode()) {
    return validateProductionSecret('APP_ENCRYPTION_KEY', configured);
  }
  return configured || DEFAULT_DEV_KEY_SEED;
}

function deriveLegacySha256Key(rawSecret: string): Buffer {
  return crypto.createHash('sha256').update(rawSecret, 'utf8').digest();
}

function deriveScryptKey(rawSecret: string, salt: Buffer): Buffer {
  return crypto.scryptSync(rawSecret, salt, 32, SCRYPT_PARAMS);
}

export function encryptSecret(plaintext: string, aad?: string): string {
  const rawSecret = getRawEncryptionSecret();
  const salt = crypto.randomBytes(16);
  const key = deriveScryptKey(rawSecret, salt);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv, {
    authTagLength: 16,
  });
  if (aad !== undefined) {
    cipher.setAAD(Buffer.from(aad, 'utf8'));
  }
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return [
    'v2',
    salt.toString('base64url'),
    iv.toString('base64url'),
    authTag.toString('base64url'),
    ciphertext.toString('base64url'),
  ].join(':');
}

export function decryptSecret(encoded: string, aad?: string): string {
  const parts = encoded.split(':');
  const rawSecret = getRawEncryptionSecret();

  if (parts[0] === 'v2' && parts.length === 5) {
    const [, saltB64, ivB64, tagB64, dataB64] = parts;
    if (!saltB64 || !ivB64 || !tagB64 || !dataB64) {
      throw new Error('Malformed encrypted payload.');
    }

    const salt = Buffer.from(saltB64, 'base64url');
    const iv = Buffer.from(ivB64, 'base64url');
    const authTag = Buffer.from(tagB64, 'base64url');
    const ciphertext = Buffer.from(dataB64, 'base64url');

    if (salt.length !== 16 || iv.length !== 12 || authTag.length !== 16) {
      throw new Error('Invalid encrypted payload parameters.');
    }

    const key = deriveScryptKey(rawSecret, salt);
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv, {
      authTagLength: 16,
    });
    if (aad !== undefined) {
      decipher.setAAD(Buffer.from(aad, 'utf8'));
    }
    decipher.setAuthTag(authTag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return plaintext.toString('utf8');
  }

  // Read-only backward compatibility for legacy v1 SHA-256 derived rows
  if (parts[0] === 'v1' && parts.length === 4) {
    const [, ivB64, tagB64, dataB64] = parts;
    if (!ivB64 || !tagB64 || !dataB64) {
      throw new Error('Malformed encrypted payload.');
    }

    const iv = Buffer.from(ivB64, 'base64url');
    const authTag = Buffer.from(tagB64, 'base64url');
    const ciphertext = Buffer.from(dataB64, 'base64url');

    if (iv.length !== 12 || authTag.length !== 16) {
      throw new Error('Invalid encrypted payload parameters.');
    }

    const key = deriveLegacySha256Key(rawSecret);
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv, {
      authTagLength: 16,
    });
    if (aad !== undefined) {
      decipher.setAAD(Buffer.from(aad, 'utf8'));
    }
    decipher.setAuthTag(authTag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return plaintext.toString('utf8');
  }

  throw new Error('Unsupported encrypted payload format.');
}
