import { parseCvYearMonth } from '@/lib/i18n/date-parse';

const FLASH_CLASSES = [
  'ring-2',
  'ring-[var(--accent)]',
  'ring-offset-2',
  'ring-offset-[var(--bg-canvas)]',
  'rounded-xl',
] as const;

const activeTimers = new WeakMap<HTMLElement, number>();

/** Scrolls target into view, flashes an accent ring for 2.4s, and focuses its first field. */
export function highlightAndFocusCoachTarget(targetId: string): void {
  if (typeof document === 'undefined' || !targetId) return;
  const target = Array.from(document.querySelectorAll<HTMLElement>('[data-coach-target]')).find(
    (node) => node.dataset.coachTarget === targetId,
  );
  if (!target) return;

  target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const prevTimer = activeTimers.get(target);
  if (prevTimer !== undefined) window.clearTimeout(prevTimer);

  target.classList.add(...FLASH_CLASSES);
  const timer = window.setTimeout(() => {
    target.classList.remove(...FLASH_CLASSES);
    activeTimers.delete(target);
  }, 2400);
  activeTimers.set(target, timer);

  const focusable = target.querySelector<HTMLElement>(
    'input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled])',
  );
  focusable?.focus({ preventScroll: true });
}

/** Computes inclusive tenure `{ years, months }` from CV dates (UTC now when `isCurrent`). */
export function computeTenureParts(
  startDate: string,
  endDate: string,
  isCurrent: boolean,
): { years: number; months: number } | null {
  const start = parseCvYearMonth(startDate);
  if (!start) return null;
  const end = isCurrent
    ? { year: new Date().getUTCFullYear(), month: new Date().getUTCMonth() + 1 }
    : parseCvYearMonth(endDate);
  if (!end) return null;

  const diff = (end.year - start.year) * 12 + (end.month - start.month);
  if (diff < 0) return null;
  const totalMonths = diff + 1;
  return { years: Math.floor(totalMonths / 12), months: totalMonths % 12 };
}

/** Formats localized tenure string from `computeTenureParts`, or `null` if unavailable. */
export function formatTenureLabel(
  startDate: string,
  endDate: string,
  isCurrent: boolean,
  t: (key: string, params?: Record<string, string | number>) => string,
): string | null {
  const parts = computeTenureParts(startDate, endDate, isCurrent);
  if (!parts) return null;
  if (parts.years > 0 && parts.months > 0) {
    return t('profile.tenureYearsMonths', { years: parts.years, months: parts.months });
  }
  return parts.years > 0
    ? t('profile.tenureYearsOnly', { years: parts.years })
    : t('profile.tenureMonthsOnly', { months: parts.months });
}
