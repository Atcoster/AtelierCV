import { decodeHtmlEntities } from './text-utils';

export function collectJobPostingNodes(node: unknown, out: Array<Record<string, unknown>>): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) {
      collectJobPostingNodes(item, out);
    }
    return;
  }

  const record = node as Record<string, unknown>;
  const rawType = record['@type'];
  const isJobPosting =
    rawType === 'JobPosting' ||
    (Array.isArray(rawType) && rawType.some((t) => t === 'JobPosting'));

  if (isJobPosting) {
    out.push(record);
  }

  if (Array.isArray(record['@graph'])) {
    collectJobPostingNodes(record['@graph'], out);
  }
}

export function extractStringField(val: unknown): string {
  if (typeof val === 'string') return decodeHtmlEntities(val).trim();
  if (val && typeof val === 'object' && 'name' in val) {
    const name = (val as { name?: unknown }).name;
    if (typeof name === 'string') return decodeHtmlEntities(name).trim();
  }
  return '';
}

function formatNumberWithCommas(val: number): string {
  return Math.round(val).toLocaleString('en-US');
}

function formatCurrencyPrefix(currency: string): string {
  const code = currency.trim().toUpperCase();
  if (code === 'USD' || code === '$') return '$';
  if (code === 'EUR' || code === '€') return '€';
  if (code === 'GBP' || code === '£') return '£';
  return code ? `${code} ` : '';
}

function formatUnitSuffix(unitRaw: string): string {
  const u = unitRaw.trim().toUpperCase();
  if (u === 'YEAR' || u === 'ANNUAL' || u === 'ANNUALLY') return '/yr';
  if (u === 'MONTH' || u === 'MONTHLY') return '/mo';
  if (u === 'WEEK' || u === 'WEEKLY') return '/wk';
  if (u === 'HOUR' || u === 'HOURLY') return '/hr';
  return '';
}

export function parseJsonLdSalary(raw: unknown): string {
  if (!raw) return '';
  if (typeof raw === 'string') return decodeHtmlEntities(raw).trim().slice(0, 80);
  if (Array.isArray(raw)) {
    for (const item of raw) {
      const parsed = parseJsonLdSalary(item);
      if (parsed) return parsed;
    }
    return '';
  }
  if (typeof raw !== 'object') return '';

  const obj = raw as Record<string, unknown>;
  const currency = typeof obj.currency === 'string' ? obj.currency : '';
  const valueNode =
    obj.value && typeof obj.value === 'object'
      ? (obj.value as Record<string, unknown>)
      : obj;

  const minVal = Number(valueNode.minValue);
  const maxVal = Number(valueNode.maxValue);
  const singleVal = Number(valueNode.value);
  const unitText = typeof valueNode.unitText === 'string' ? valueNode.unitText : '';

  const prefix = formatCurrencyPrefix(currency);
  const suffix = formatUnitSuffix(unitText);

  if (Number.isFinite(minVal) && minVal > 0 && Number.isFinite(maxVal) && maxVal > 0) {
    return `${prefix}${formatNumberWithCommas(minVal)} – ${prefix}${formatNumberWithCommas(maxVal)}${suffix}`.slice(
      0,
      80,
    );
  }
  if (Number.isFinite(singleVal) && singleVal > 0) {
    return `${prefix}${formatNumberWithCommas(singleVal)}${suffix}`.slice(0, 80);
  }
  if (Number.isFinite(minVal) && minVal > 0) {
    return `${prefix}${formatNumberWithCommas(minVal)}+${suffix}`.slice(0, 80);
  }
  return '';
}

export function parseJsonLdLocation(job: Record<string, unknown>): string {
  const locations: string[] = [];
  const rawLoc = job.jobLocation;
  const items = Array.isArray(rawLoc) ? rawLoc : rawLoc ? [rawLoc] : [];

  for (const loc of items) {
    if (typeof loc === 'string') {
      const clean = decodeHtmlEntities(loc).trim();
      if (clean && !locations.includes(clean)) locations.push(clean);
      continue;
    }
    if (!loc || typeof loc !== 'object') continue;
    const locRec = loc as Record<string, unknown>;
    const addr =
      locRec.address && typeof locRec.address === 'object'
        ? (locRec.address as Record<string, unknown>)
        : null;

    if (addr) {
      const parts = [
        extractStringField(addr.addressLocality),
        extractStringField(addr.addressRegion),
        extractStringField(addr.addressCountry),
      ].filter(Boolean);
      const uniqueParts = parts.filter(
        (part, idx) => parts.findIndex((p) => p.toLowerCase() === part.toLowerCase()) === idx,
      );
      if (uniqueParts.length > 0) {
        const joined = uniqueParts.join(', ');
        if (!locations.includes(joined)) locations.push(joined);
        continue;
      }
    }

    const name = extractStringField(locRec.name);
    if (name && !locations.includes(name)) locations.push(name);
  }

  const jobLocationType =
    typeof job.jobLocationType === 'string' ? job.jobLocationType.toUpperCase() : '';
  const isRemote = jobLocationType.includes('TELECOMMUTE') || jobLocationType.includes('REMOTE');

  if (isRemote) {
    const reqLoc = job.applicantLocationRequirements;
    const reqList = Array.isArray(reqLoc) ? reqLoc : reqLoc ? [reqLoc] : [];
    const reqNames = reqList.map(extractStringField).filter(Boolean);
    if (locations.length > 0) {
      const base = locations.slice(0, 2).join(' / ');
      return base.toLowerCase().includes('remote')
        ? base.slice(0, 120)
        : `${base} (Remote)`.slice(0, 120);
    }
    if (reqNames.length > 0) {
      return `Remote (${reqNames.slice(0, 2).join(', ')})`.slice(0, 120);
    }
    return 'Remote';
  }

  return locations.slice(0, 2).join(' / ').slice(0, 120);
}
