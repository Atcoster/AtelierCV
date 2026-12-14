import type { CVDesignConfig } from '@/types';

const DEFAULT_SIDEBAR_KEYS = new Set([
  'skills',
  'languages',
  'certifications',
  'education',
  'volunteer',
  'recommendations',
  'strengths',
  'myTime',
  'lifePhilosophy',
  'interests',
]);

/**
 * Resolve whether a section key currently renders in the main or sidebar column.
 */
export function resolveSectionColumn(
  key: string,
  design: CVDesignConfig,
  orderedKeys: string[],
): 'main' | 'sidebar' {
  const rawCustomId = key.startsWith('custom:') ? key.slice(7) : key;
  const override =
    design.sectionPlacementOverrides?.[key] ??
    design.sectionPlacementOverrides?.[`custom:${rawCustomId}`] ??
    design.sectionPlacementOverrides?.[rawCustomId];
  if (override === 'main' || override === 'sidebar') {
    return override;
  }
  const custom = design.customSections.find(
    (s) => s.id === key || `custom:${s.id}` === key,
  );
  if (custom) {
    return custom.placement === 'sidebar' ? 'sidebar' : 'main';
  }
  if (
    key === 'education' &&
    orderedKeys.indexOf('education') < orderedKeys.indexOf('workExperience')
  ) {
    return 'main';
  }
  return DEFAULT_SIDEBAR_KEYS.has(key) ? 'sidebar' : 'main';
}

/**
 * Toggle a section's target column (`main` vs `sidebar`) while syncing custom section placement.
 */
export function toggleSectionColumnPlacement(
  design: CVDesignConfig,
  key: string,
  orderedKeys: string[],
): CVDesignConfig {
  const current = resolveSectionColumn(key, design, orderedKeys);
  const nextCol: 'main' | 'sidebar' = current === 'sidebar' ? 'main' : 'sidebar';
  const rawCustomId = key.startsWith('custom:') ? key.slice(7) : key;

  const nextOverrides: Record<string, 'main' | 'sidebar'> = {
    ...(design.sectionPlacementOverrides ?? {}),
    [key]: nextCol,
  };
  if (key.startsWith('custom:')) {
    nextOverrides[rawCustomId] = nextCol;
  }

  const nextCustomSections = design.customSections.map((sec) =>
    sec.id === rawCustomId ? { ...sec, placement: nextCol } : sec,
  );

  return {
    ...design,
    sectionPlacementOverrides: nextOverrides,
    customSections: nextCustomSections,
  };
}
