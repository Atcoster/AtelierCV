import type { BadgeTone } from '@/components/ui';
import { LOCALE_META, type AppLocale } from '@/lib/i18n';
import type {
  ApplicationPipelineColumn,
  ApplicationStatus,
  CareerProfile,
  CVDocument,
} from '@/types';

export function formatShortDate(iso?: string | null, locale: AppLocale = 'en'): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const bcp47 = LOCALE_META[locale]?.bcp47 ?? 'en-US';
  return new Intl.DateTimeFormat(bcp47, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function computeProfileCompletion(profile: CareerProfile): number {
  let score = 0;
  if (profile.personalDetails.fullName.trim()) score += 12;
  if (profile.personalDetails.email.trim()) score += 8;
  if (profile.personalDetails.location.trim()) score += 5;
  if (profile.headline.trim()) score += 10;
  if (profile.summary.trim().length >= 40) score += 15;
  if (profile.workExperience.length > 0) score += 20;
  if (profile.education.length > 0) score += 10;
  if (profile.skills.length >= 3) score += 10;
  if (profile.projects.length > 0 || profile.certifications.length > 0) score += 5;
  if (profile.languages.length > 0 || profile.volunteer.length > 0) score += 5;
  return Math.min(100, score);
}

export function computeCvCompletion(cv: CVDocument): number {
  return computeProfileCompletion(cv.profileSnapshot);
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function triggerExportDownload(
  url: string,
  fallbackFilename: string,
  init?: RequestInit,
): Promise<{ engine?: string; filename: string }> {
  const res = await fetch(url, init);
  if (!res.ok) {
    let message = 'Export failed.';
    try {
      const json = (await res.json()) as { error?: string };
      if (json.error) message = json.error;
    } catch {
      // Ignore JSON parse failure on binary error response
    }
    throw new Error(message);
  }
  const engine = res.headers.get('x-export-engine') ?? undefined;
  const disposition = res.headers.get('content-disposition') ?? '';
  const match = /filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i.exec(disposition);
  const filename = match?.[1] ? decodeURIComponent(match[1]) : fallbackFilename;
  const blob = await res.blob();
  downloadBlob(blob, filename);
  return { engine, filename };
}

export const APPLICATION_STATUS_META: Record<
  ApplicationStatus,
  {
    label: string;
    labelKey: string;
    tone: BadgeTone;
    column: 'saved' | 'applied' | 'interviewing' | 'offer' | 'archived';
  }
> = {
  saved: { label: 'Saved', labelKey: 'applications.statusSaved', tone: 'neutral', column: 'saved' },
  tailoring: {
    label: 'Tailoring',
    labelKey: 'applications.statusTailoring',
    tone: 'info',
    column: 'saved',
  },
  applied: {
    label: 'Applied',
    labelKey: 'applications.statusApplied',
    tone: 'accent',
    column: 'applied',
  },
  screening: {
    label: 'Screening',
    labelKey: 'applications.statusScreening',
    tone: 'warning',
    column: 'applied',
  },
  interviewing: {
    label: 'Interviewing',
    labelKey: 'applications.statusInterviewing',
    tone: 'warning',
    column: 'interviewing',
  },
  offer: { label: 'Offer', labelKey: 'applications.statusOffer', tone: 'success', column: 'offer' },
  archived: {
    label: 'Archived',
    labelKey: 'applications.statusArchived',
    tone: 'neutral',
    column: 'archived',
  },
  rejected: {
    label: 'Rejected',
    labelKey: 'applications.statusRejected',
    tone: 'danger',
    column: 'archived',
  },
};

export function humanizeApplicationStatusSlug(status: ApplicationStatus): string {
  return status
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function resolveApplicationStatusBadge(
  status: ApplicationStatus,
  columns?: ApplicationPipelineColumn[],
): {
  label: string;
  labelKey: string | null;
  tone: BadgeTone;
} {
  const builtin = APPLICATION_STATUS_META[status];
  const matchedCol = columns?.find((col) => col.id === status);

  if (matchedCol) {
    if (matchedCol.isDefault && builtin) {
      return {
        label: matchedCol.label,
        labelKey: builtin.labelKey,
        tone: matchedCol.tone,
      };
    }
    return {
      label: matchedCol.label,
      labelKey: null,
      tone: matchedCol.tone,
    };
  }

  if (builtin) {
    return {
      label: builtin.label,
      labelKey: builtin.labelKey,
      tone: builtin.tone,
    };
  }

  return {
    label: humanizeApplicationStatusSlug(status),
    labelKey: null,
    tone: 'neutral',
  };
}

export function newItemId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
