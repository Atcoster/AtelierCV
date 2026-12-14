import type { CareerProfile } from '@/types';

export interface SectionEditorProps {
  profile: CareerProfile;
  onChange: (updater: (prev: CareerProfile) => CareerProfile) => void;
  onOpenPhotoStudio?: () => void;
}

export interface PendingRemoveState<T extends string = string> {
  type: T;
  id: string;
  label: string;
}

export function updateItemById<T extends { id: string }>(
  items: T[],
  id: string,
  patch: Partial<T>,
): T[] {
  return items.map((item) => (item.id === id ? { ...item, ...patch } : item));
}

export function removeItemById<T extends { id: string }>(items: T[], id: string): T[] {
  return items.filter((item) => item.id !== id);
}

export function moveListItem<T>(items: T[], index: number, delta: -1 | 1): T[] {
  const target = index + delta;
  if (target < 0 || target >= items.length) return items;
  const copy = [...items];
  const [removed] = copy.splice(index, 1);
  if (removed !== undefined) {
    copy.splice(target, 0, removed);
  }
  return copy;
}

export function parseCommaList(value: string): string[] {
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}
