import type {
  CareerProfile,
  CVDesignConfig,
  CVVisibilityConfig,
  LanguageItem,
} from '@/types';
import { displayUrl, resolveSafeHref } from './format-and-photo';

export function resolveVisibility(design: CVDesignConfig): CVVisibilityConfig {
  return {
    showHeadline: design.visibility?.showHeadline ?? true,
    showEmail: design.visibility?.showEmail ?? true,
    showPhone: design.visibility?.showPhone ?? true,
    showLocation: design.visibility?.showLocation ?? true,
    showLinks: design.visibility?.showLinks ?? true,
    showDecorations: design.visibility?.showDecorations ?? true,
    showSkillMeters: design.visibility?.showSkillMeters ?? true,
    showLanguageMeters: design.visibility?.showLanguageMeters ?? true,
  };
}

export interface ContactEntry {
  key: string;
  label: string;
  href?: string;
}

export function collectContacts(
  profile: CareerProfile,
  visibility: CVVisibilityConfig,
): ContactEntry[] {
  const { personalDetails } = profile;
  const entries: ContactEntry[] = [];

  if (visibility.showEmail && personalDetails.email.trim()) {
    entries.push({
      key: 'email',
      label: personalDetails.email.trim(),
      href: `mailto:${personalDetails.email.trim()}`,
    });
  }
  if (visibility.showPhone && personalDetails.phone.trim()) {
    entries.push({
      key: 'phone',
      label: personalDetails.phone.trim(),
      href: `tel:${personalDetails.phone.trim().replace(/\s+/g, '')}`,
    });
  }
  if (visibility.showLocation && personalDetails.location.trim()) {
    entries.push({
      key: 'location',
      label: personalDetails.location.trim(),
    });
  }

  if (visibility.showLinks) {
    const seenUrls = new Set<string>();
    const rawUrls = [
      personalDetails.website,
      personalDetails.linkedinUrl,
      personalDetails.githubUrl,
      personalDetails.portfolioUrl,
      ...personalDetails.links.map((l) => l.url),
    ];

    rawUrls.forEach((raw, idx) => {
      const clean = displayUrl(raw);
      if (!clean || seenUrls.has(clean)) return;
      seenUrls.add(clean);
      entries.push({
        key: `url-${idx}`,
        label: clean,
        href: resolveSafeHref(raw),
      });
    });
  }

  return entries;
}

export function languageProficiencyToPercent(item: LanguageItem): number {
  switch (item.proficiency) {
    case 'Native':
    case 'Bilingual':
      return 98;
    case 'Full Professional':
      return 85;
    case 'Professional Working':
      return 70;
    case 'Limited Working':
      return 50;
    case 'Elementary':
    default:
      return 30;
  }
}

export function languageProficiencyToDots(item: LanguageItem): number {
  switch (item.proficiency) {
    case 'Native':
    case 'Bilingual':
      return 5;
    case 'Full Professional':
      return 4;
    case 'Professional Working':
      return 3;
    case 'Limited Working':
      return 2;
    case 'Elementary':
    default:
      return 1;
  }
}
