import type { CVCustomSection, CVDesignConfig } from '@/types';
import { ALL_STANDARD_SECTION_KEYS, createClientId } from '../types';

/**
 * Build a deduplicated, normalized ordered list of all standard + custom section keys.
 */
export function buildOrderedSectionKeys(design: CVDesignConfig): string[] {
  const customIds = new Set(design.customSections.map((c) => c.id));
  const seen = new Set<string>();
  const merged: string[] = [];

  for (const rawKey of design.sectionOrder) {
    const normalized = customIds.has(rawKey) ? `custom:${rawKey}` : rawKey;
    if (!seen.has(normalized)) {
      merged.push(normalized);
      seen.add(normalized);
    }
  }
  for (const key of ALL_STANDARD_SECTION_KEYS) {
    if (!seen.has(key)) {
      merged.push(key);
      seen.add(key);
    }
  }
  for (const c of design.customSections) {
    const cKey = `custom:${c.id}`;
    if (!seen.has(cKey)) {
      merged.push(cKey);
      seen.add(cKey);
    }
  }
  return merged;
}

export function isSectionKeyHidden(design: CVDesignConfig, key: string): boolean {
  if (key.startsWith('custom:')) {
    const raw = key.slice(7);
    return design.hiddenSections.includes(key) || design.hiddenSections.includes(raw);
  }
  return design.hiddenSections.includes(key);
}

export function toggleSectionKeyHidden(
  design: CVDesignConfig,
  key: string,
): string[] {
  const customIds = new Set(design.customSections.map((c) => c.id));
  const normalized = customIds.has(key) ? `custom:${key}` : key;
  const rawId = normalized.startsWith('custom:') ? normalized.slice(7) : null;
  const isHidden = isSectionKeyHidden(design, normalized);
  const stripped = design.hiddenSections.filter(
    (s) => s !== normalized && (rawId === null || s !== rawId),
  );
  return isHidden ? stripped : [...stripped, normalized];
}

export function moveSectionKeyByDelta(
  ordered: string[],
  index: number,
  delta: number,
): string[] | null {
  const target = index + delta;
  if (target < 0 || target >= ordered.length) return null;
  const next = [...ordered];
  const [picked] = next.splice(index, 1);
  if (picked === undefined) return null;
  next.splice(target, 0, picked);
  return next;
}

export function reorderSectionKeys(
  ordered: string[],
  fromKey: string,
  toKey: string,
): string[] | null {
  if (fromKey === toKey) return null;
  const fromIdx = ordered.indexOf(fromKey);
  const toIdx = ordered.indexOf(toKey);
  if (fromIdx < 0 || toIdx < 0) return null;
  const next = [...ordered];
  const [picked] = next.splice(fromIdx, 1);
  if (picked === undefined) return null;
  next.splice(toIdx, 0, picked);
  return next;
}

export function duplicateCustomSectionInDesign(
  design: CVDesignConfig,
  orderedSections: string[],
  section: CVCustomSection,
  copyTitle: string,
): CVDesignConfig {
  const newId = `custom-${createClientId().slice(0, 8)}`;
  const copy: CVCustomSection = {
    ...structuredClone(section),
    id: newId,
    title: copyTitle,
  };
  return {
    ...design,
    customSections: [...design.customSections, copy],
    sectionOrder: [...orderedSections, `custom:${newId}`],
  };
}

export function deleteCustomSectionInDesign(
  design: CVDesignConfig,
  orderedSections: string[],
  id: string,
): CVDesignConfig {
  const prefixed = `custom:${id}`;
  const nextOverrides = { ...(design.sectionPlacementOverrides ?? {}) };
  delete nextOverrides[id];
  delete nextOverrides[prefixed];
  return {
    ...design,
    customSections: design.customSections.filter((s) => s.id !== id),
    sectionOrder: orderedSections.filter((k) => k !== id && k !== prefixed),
    hiddenSections: design.hiddenSections.filter((k) => k !== id && k !== prefixed),
    sectionPlacementOverrides: nextOverrides,
  };
}

export function addCustomSectionInDesign(
  design: CVDesignConfig,
  orderedSections: string[],
  title: string,
  heading: string,
  subheading: string,
): CVDesignConfig {
  const id = `custom-${createClientId().slice(0, 8)}`;
  return {
    ...design,
    customSections: [
      ...design.customSections,
      {
        id,
        title,
        placement: 'main',
        items: [
          {
            id: createClientId(),
            heading,
            subheading,
            dateRange: '2025',
            description: '',
            bullets: [],
          },
        ],
      },
    ],
    sectionOrder: [...orderedSections, `custom:${id}`],
  };
}
