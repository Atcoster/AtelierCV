const SENSITIVE_PATTERNS: Array<[RegExp, string]> = [
  [/(Bearer\s+)[A-Za-z0-9._\-+/=]+/gi, '$1[REDACTED]'],
  [/\b(sk-ant-[A-Za-z0-9_\-]{12,})\b/g, '[REDACTED_ANTHROPIC_KEY]'],
  [/\b(sk-[A-Za-z0-9_\-]{12,})\b/g, '[REDACTED_OPENAI_KEY]'],
  [/\b(AIza[0-9A-Za-z\-_]{20,})\b/g, '[REDACTED_GEMINI_KEY]'],
  [/(password|passwordHash|secret|token|apiKey|authorization)["']?\s*[:=]\s*["']?[^"'\s,}]+/gi, '$1=[REDACTED]'],
];

function redactString(input: string): string {
  let out = input;
  for (const [pattern, replacement] of SENSITIVE_PATTERNS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

function redactValue(value: unknown, depth = 0): unknown {
  if (depth > 5) return '[TRUNCATED]';
  if (typeof value === 'string') return redactString(value);
  if (value instanceof Error) {
    return {
      name: value.name,
      message: redactString(value.message),
    };
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, depth + 1));
  }
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (/password|secret|token|apikey|authorization|encrypted/i.test(k)) {
        result[k] = '[REDACTED]';
      } else {
        result[k] = redactValue(v, depth + 1);
      }
    }
    return result;
  }
  return value;
}

export const logger = {
  info(message: string, meta?: Record<string, unknown>) {
    const safeMsg = redactString(message);
    if (meta) {
      console.info(`[AtelierCV] ${safeMsg}`, redactValue(meta));
    } else {
      console.info(`[AtelierCV] ${safeMsg}`);
    }
  },
  warn(message: string, meta?: Record<string, unknown>) {
    const safeMsg = redactString(message);
    if (meta) {
      console.warn(`[AtelierCV] ${safeMsg}`, redactValue(meta));
    } else {
      console.warn(`[AtelierCV] ${safeMsg}`);
    }
  },
  error(message: string, meta?: Record<string, unknown>) {
    const safeMsg = redactString(message);
    if (meta) {
      console.error(`[AtelierCV] ${safeMsg}`, redactValue(meta));
    } else {
      console.error(`[AtelierCV] ${safeMsg}`);
    }
  },
};
