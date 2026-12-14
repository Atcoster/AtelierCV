import type { ContactEntry } from './contact-and-proficiency';

const DIRECT_CONTACT_KEYS = new Set(['email', 'phone', 'location']);

export function resolveContactGridColumns(count: number): 1 | 2 | 3 {
  if (count <= 1) return 1;
  if (count === 2 || count === 4) return 2;
  return 3;
}

function partitionContactGroups(contacts: ContactEntry[]): {
  direct: ContactEntry[];
  links: ContactEntry[];
} {
  const direct: ContactEntry[] = [];
  const links: ContactEntry[] = [];
  for (const item of contacts) {
    if (DIRECT_CONTACT_KEYS.has(item.key)) {
      direct.push(item);
    } else {
      links.push(item);
    }
  }
  return { direct, links };
}

export function buildCenteredContactRows(contacts: ContactEntry[]): ContactEntry[][] {
  const { direct, links } = partitionContactGroups(contacts);
  const rows: ContactEntry[][] = [];
  if (direct.length > 0) rows.push(direct);
  if (links.length > 0) {
    if (links.length <= 3) {
      rows.push(links);
    } else if (links.length === 4) {
      rows.push(links.slice(0, 2), links.slice(2));
    } else {
      for (let i = 0; i < links.length; i += 3) {
        rows.push(links.slice(i, i + 3));
      }
    }
  }
  return rows;
}

export function buildAtsContactRows(contacts: ContactEntry[]): ContactEntry[][] {
  const { direct, links } = partitionContactGroups(contacts);
  const rows: ContactEntry[][] = [];
  if (direct.length > 0) rows.push(direct);
  if (links.length > 0) rows.push(links);
  return rows;
}
