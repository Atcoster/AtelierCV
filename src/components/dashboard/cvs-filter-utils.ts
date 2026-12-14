import type { CVDocument } from '@/types';

export type CvSortBy = 'updated-desc' | 'updated-asc' | 'title' | 'ats';
export type CvDemoFilter = 'all' | 'mine' | 'demo';

export interface SelectOption {
  value: string;
  label: string;
}

export function buildPersonOptions(cvs: CVDocument[], allLabel: string): SelectOption[] {
  const names = Array.from(
    new Set(
      cvs
        .map((c) => c.profileSnapshot?.personalDetails?.fullName?.trim() ?? '')
        .filter(Boolean),
    ),
  ).sort((a, b) => a.localeCompare(b));

  return [
    { value: 'all', label: allLabel },
    ...names.map((name) => ({ value: name, label: name })),
  ];
}

export function buildTemplateOptions(cvs: CVDocument[], allLabel: string): SelectOption[] {
  const ids = Array.from(new Set(cvs.map((c) => c.templateId))).sort();
  return [
    { value: 'all', label: allLabel },
    ...ids.map((id) => ({ value: id, label: id })),
  ];
}

export interface CvFilterParams {
  searchQuery: string;
  personFilter: string;
  templateFilter: string;
  demoFilter: CvDemoFilter;
  sortBy: CvSortBy;
}

export function filterAndSortCvs(cvs: CVDocument[], params: CvFilterParams): CVDocument[] {
  const q = params.searchQuery.trim().toLowerCase();
  const list = cvs.filter((cv) => {
    const personName = cv.profileSnapshot?.personalDetails?.fullName?.trim() ?? '';
    if (params.personFilter !== 'all' && personName !== params.personFilter) return false;
    if (params.templateFilter !== 'all' && cv.templateId !== params.templateFilter) return false;
    if (params.demoFilter === 'mine' && cv.isDemo) return false;
    if (params.demoFilter === 'demo' && !cv.isDemo) return false;
    if (!q) return true;
    return (
      cv.title.toLowerCase().includes(q) ||
      cv.targetRole.toLowerCase().includes(q) ||
      cv.targetCompany.toLowerCase().includes(q) ||
      cv.templateId.toLowerCase().includes(q) ||
      personName.toLowerCase().includes(q)
    );
  });

  return [...list].sort((a, b) => {
    if (params.sortBy === 'updated-asc') return a.updatedAt.localeCompare(b.updatedAt);
    if (params.sortBy === 'title') return a.title.localeCompare(b.title);
    if (params.sortBy === 'ats') return (b.atsReport?.score ?? -1) - (a.atsReport?.score ?? -1);
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}
