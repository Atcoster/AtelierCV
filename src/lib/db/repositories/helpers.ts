import type { SQLOutputValue } from 'node:sqlite';

export type DbRow = Record<string, SQLOutputValue>;

export function str(val: SQLOutputValue | undefined, fallback = ''): string {
  return typeof val === 'string' ? val : fallback;
}

export function optStr(val: SQLOutputValue | undefined): string | null {
  return typeof val === 'string' ? val : null;
}

export function num(val: SQLOutputValue | undefined, fallback = 0): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'bigint') return Number(val);
  return fallback;
}

export function boolFromInt(val: SQLOutputValue | undefined): boolean {
  return num(val, 0) === 1;
}

export function parseJsonSafe<T>(raw: SQLOutputValue | undefined, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function nowIso(): string {
  return new Date().toISOString();
}
