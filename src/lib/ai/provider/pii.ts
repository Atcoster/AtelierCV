import { redactPiiText } from '@/lib/security';
import type { LlmPiiContext } from './types';

const STREET_ADDRESS_REGEX =
  /\b\d{1,5}\s+[A-Z][A-Za-z0-9\s.-]{2,35}\s+(?:Street|St\.?|Avenue|Ave\.?|Road|Rd\.?|Boulevard|Blvd\.?|Lane|Ln\.?|Drive|Dr\.?|Way|Strasse|Straße|Platz|Rue|Via|Allee|Gasse)\b/gi;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function replaceLiteralCaseInsensitive(
  source: string,
  search: string | undefined,
  replacement: string,
): string {
  const trimmed = search?.trim();
  if (!trimmed || trimmed.length < 2) return source;
  return source.replace(new RegExp(escapeRegex(trimmed), 'gi'), () => replacement);
}

function replaceBoundaryTermCaseInsensitive(
  source: string,
  search: string | undefined,
  replacement: string,
): string {
  const trimmed = search?.trim();
  if (!trimmed || trimmed.length < 2) return source;
  const startsAlphaNum = /^[\p{L}\p{N}]/u.test(trimmed);
  const endsAlphaNum = /[\p{L}\p{N}]$/u.test(trimmed);
  const prefix = startsAlphaNum ? '(?:^|[^\\p{L}\\p{N}])' : '';
  const suffix = endsAlphaNum ? '(?=$|[^\\p{L}\\p{N}])' : '';
  return source.replace(
    new RegExp(`${prefix}${escapeRegex(trimmed)}${suffix}`, 'giu'),
    (match) => {
      const leading = match.slice(0, match.length - trimmed.length);
      return `${leading}${replacement}`;
    },
  );
}

export function redactPiiForExternalLlm(text: string, piiContext?: LlmPiiContext): string {
  let out = text;

  const compEntries: Array<[string | undefined, string]> = [
    [piiContext?.currentOffer, '[CURRENT_OFFER]'],
    [piiContext?.targetComp, '[TARGET_COMP]'],
  ];
  compEntries.sort((a, b) => (b[0]?.trim().length ?? 0) - (a[0]?.trim().length ?? 0));
  for (const [value, token] of compEntries) {
    out = replaceLiteralCaseInsensitive(out, value, token);
  }

  out = replaceBoundaryTermCaseInsensitive(out, piiContext?.recipientName, '[RECIPIENT_NAME]');
  out = replaceBoundaryTermCaseInsensitive(out, piiContext?.location, '[LOCATION_REDACTED]');
  out = out.replace(
    /^(Location):\s*(?!Not specified\b).+$/gim,
    '$1: [LOCATION_REDACTED]',
  );

  out = redactPiiText(out)
    .replace(STREET_ADDRESS_REGEX, '[ADDRESS_REDACTED]')
    .replace(/\b(?:P\.?O\.?\s*Box|Postfach)\s+\d+\b/gi, '[ADDRESS_REDACTED]')
    .replace(/^(Name|Preferred Name):\s*(?!Not specified\b|Candidate\b).+$/gim, '$1: [CANDIDATE_NAME]')
    .replace(/^(Email):\s*.+$/gim, '$1: [EMAIL_REDACTED]')
    .replace(/^(Phone):\s*.+$/gim, '$1: [PHONE_REDACTED]');

  if (piiContext?.email?.trim()) {
    out = out.replace(new RegExp(escapeRegex(piiContext.email.trim()), 'gi'), () => '[EMAIL_REDACTED]');
  }
  if (piiContext?.phone?.trim()) {
    out = out.replace(new RegExp(escapeRegex(piiContext.phone.trim()), 'gi'), () => '[PHONE_REDACTED]');
  }

  const candidateNames = [piiContext?.fullName, piiContext?.preferredName]
    .filter((n): n is string => Boolean(n?.trim()))
    .sort((a, b) => b.trim().length - a.trim().length);
  for (const name of candidateNames) {
    out = replaceBoundaryTermCaseInsensitive(out, name, '[CANDIDATE_NAME]');
  }

  return out;
}

export function restoreCandidateNameInValue(value: unknown, piiContext: LlmPiiContext): unknown {
  if (typeof value === 'string') {
    let out = value;
    const candidateName = piiContext.fullName?.trim() || piiContext.preferredName?.trim();
    if (candidateName) {
      out = out.replace(/\[CANDIDATE_NAME\]/g, () => candidateName);
    }
    const recipientName = piiContext.recipientName?.trim();
    if (recipientName) {
      out = out.replace(/\[RECIPIENT_NAME\]/g, () => recipientName);
    }
    const currentOffer = piiContext.currentOffer?.trim();
    if (currentOffer) {
      out = out.replace(/\[CURRENT_OFFER\]/g, () => currentOffer);
    }
    const targetComp = piiContext.targetComp?.trim();
    if (targetComp) {
      out = out.replace(/\[TARGET_COMP\]/g, () => targetComp);
    }
    return out;
  }
  if (Array.isArray(value)) {
    return value.map((item) => restoreCandidateNameInValue(item, piiContext));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = restoreCandidateNameInValue(v, piiContext);
    }
    return out;
  }
  return value;
}
