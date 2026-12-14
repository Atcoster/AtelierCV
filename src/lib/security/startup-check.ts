const PLACEHOLDER_SECRET_PREFIXES = [
  'replace-with-',
  'change-me-',
  'your-secret-',
] as const;

export type RequiredProductionSecretName =
  | 'SESSION_SECRET'
  | 'APP_ENCRYPTION_KEY'
  | 'PRINT_TOKEN_SECRET';

/** Returns true when strict production secret enforcement is active. */
export function isStrictProductionSecretsMode(): boolean {
  return (
    process.env.NODE_ENV === 'production' &&
    process.env.ALLOW_DEV_FALLBACK_SECRETS !== 'true'
  );
}

/** Returns true if a secret value starts with a known documentation placeholder prefix. */
export function isPlaceholderSecret(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  return PLACEHOLDER_SECRET_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

/** Validates a single production secret for presence, length (>= 32), and non-placeholder value. */
export function validateProductionSecret(
  envName: RequiredProductionSecretName,
  rawValue?: string,
): string {
  const configured = rawValue?.trim();
  if (!configured || configured.length < 32) {
    throw new Error(
      `${envName} must be configured with at least 32 characters in production.`,
    );
  }
  if (isPlaceholderSecret(configured)) {
    throw new Error(
      `${envName} must not use a placeholder value in production. Generate a random 32+ character secret.`,
    );
  }
  return configured;
}

/** Fail-fast startup check for all required production secrets. */
export function assertProductionSecretsConfigured(): void {
  if (!isStrictProductionSecretsMode()) {
    return;
  }

  const requiredNames: RequiredProductionSecretName[] = [
    'SESSION_SECRET',
    'APP_ENCRYPTION_KEY',
    'PRINT_TOKEN_SECRET',
  ];

  const failures: string[] = [];
  for (const envName of requiredNames) {
    try {
      validateProductionSecret(envName, process.env[envName]);
    } catch (err) {
      failures.push(err instanceof Error ? err.message : `${envName} is invalid.`);
    }
  }

  if (failures.length > 0) {
    throw new Error(
      `Production startup blocked due to invalid secret configuration:\n- ${failures.join('\n- ')}`,
    );
  }
}
