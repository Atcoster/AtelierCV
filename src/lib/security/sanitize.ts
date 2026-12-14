export function stripHtmlTags(input: string): string {
  return input
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

export function sanitizePlainText(input: string, maxLength = 20000): string {
  const cleaned = stripHtmlTags(input)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return cleaned.length > maxLength ? cleaned.slice(0, maxLength) : cleaned;
}

export function sanitizeSafeUrl(
  raw: string,
  allowedProtocols: ReadonlyArray<string> = ['https:', 'http:', 'mailto:', 'tel:'],
): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (!allowedProtocols.includes(parsed.protocol)) {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

const CURRENCY_PREFIX_REGEX = /(?:[$€£¥₹]|CHF|EUR|USD|GBP|CAD|AUD|SEK|NOK|DKK|PLN)\s*$/i;
const EURO_THOUSAND_REGEX = /^\d{1,3}(?:\.\d{3})+(?:\s*[-–]\s*\d{1,3}(?:\.\d{3})+)?$/;
const SPACE_THOUSAND_RANGE_REGEX =
  /^\d{1,3}(?:\s\d{3})*(?:\s*[-–]\s*\d{1,3}(?:\s\d{3})*)+$/;
const PHONE_CANDIDATE_REGEX =
  /(?:\+\s*)?(?:\(\+?\d{1,4}\)\s*|\d)(?:[\d().]|-(?!\s)|\s(?!-)){6,}\d/g;

function isLikelyPhoneNumber(match: string, precedingText: string): boolean {
  const digits = match.replace(/\D/g, '');
  if (digits.length < 7) return false;
  if (EURO_THOUSAND_REGEX.test(match) || SPACE_THOUSAND_RANGE_REGEX.test(match)) {
    return false;
  }
  if (!match.startsWith('+') && CURRENCY_PREFIX_REGEX.test(precedingText)) {
    return false;
  }
  return true;
}

export function redactPiiText(input: string): string {
  return input
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[EMAIL_REDACTED]')
    .replace(PHONE_CANDIDATE_REGEX, (match, offset: number, fullText: string) => {
      const preceding = fullText.slice(Math.max(0, offset - 8), offset);
      return isLikelyPhoneNumber(match, preceding) ? '[PHONE_REDACTED]' : match;
    });
}
