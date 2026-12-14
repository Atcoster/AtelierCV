import { extractWorkMode } from '../lossless-capture';
import {
  extractRoleTechnologies,
  promoteParagraphsToHighlights,
} from '../linkedin-intelligence';
import type { WorkExperienceItem, WorkMode } from '@/types';
import { parseDateRange, parseEmploymentType } from './helpers';

export function extractMetricsFromText(text: string, target: string[]): void {
  const metricMatches = text.match(
    /(?:\$[\d,.]+[KMB]?|\d+(?:\.\d+)?%|\d+[xX]\b|\d{1,3}(?:,\d{3})+\+?)/g,
  );
  if (!metricMatches) return;
  for (const m of metricMatches) {
    if (!target.includes(m)) target.push(m);
  }
}

export function applyExperienceWorkMode(item: WorkExperienceItem, extraText = ''): void {
  let detected: WorkMode = item.workMode || '';
  const locMode = extractWorkMode(item.location);
  if (locMode.workMode) {
    item.location = locMode.cleaned;
    if (!detected) detected = locMode.workMode;
  }
  const roleMode = extractWorkMode(item.role);
  if (roleMode.workMode) {
    if (roleMode.cleaned) item.role = roleMode.cleaned;
    if (!detected) detected = roleMode.workMode;
  }
  const compMode = extractWorkMode(item.company);
  if (compMode.workMode) {
    if (compMode.cleaned) item.company = compMode.cleaned;
    if (!detected) detected = compMode.workMode;
  }
  if (!detected && extraText) {
    detected = extractWorkMode(extraText).workMode;
  }
  item.workMode = detected;
}

export function appendRoleTechnologiesLine(current: WorkExperienceItem, techPayload: string): void {
  const tokens = techPayload
    .split(/[,·•|;/]/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && t.length <= 45);
  for (const tok of tokens) {
    if (!current.technologies.some((existing) => existing.toLowerCase() === tok.toLowerCase())) {
      current.technologies.push(tok);
    }
  }
}

export function attachDateLineToCurrent(
  current: WorkExperienceItem,
  dateInfo: ReturnType<typeof parseDateRange>,
): void {
  current.startDate = dateInfo.startDate;
  current.endDate = dateInfo.endDate;
  current.isCurrent = dateInfo.isCurrent;
  if (dateInfo.remainder) {
    const remMode = extractWorkMode(dateInfo.remainder);
    if (remMode.workMode && !current.workMode) current.workMode = remMode.workMode;
    if (remMode.cleaned && !current.location) current.location = remMode.cleaned;
  }
}

export function applyLocationLineToCurrent(
  current: WorkExperienceItem,
  rawLine: string,
  activeGroupCompany: string,
  activeGroupLocation: string,
): string {
  const locMode = extractWorkMode(rawLine);
  if (locMode.workMode && !current.workMode) {
    current.workMode = locMode.workMode;
  }
  if (
    locMode.cleaned &&
    (!current.location ||
      (activeGroupCompany &&
        current.company === activeGroupCompany &&
        current.location === activeGroupLocation))
  ) {
    current.location = locMode.cleaned;
    if (activeGroupCompany && current.company === activeGroupCompany && !activeGroupLocation) {
      return locMode.cleaned;
    }
  }
  return activeGroupLocation;
}

export function applyCompanyLineToCurrent(current: WorkExperienceItem, rawLine: string): void {
  const empInfo = parseEmploymentType(rawLine);
  const lineMode = extractWorkMode(rawLine);
  if (lineMode.workMode && !current.workMode) current.workMode = lineMode.workMode;
  const parts = (empInfo.cleaned || rawLine).split(/\s*[·|,]\s*/).filter(Boolean);
  current.company = parts[0]?.trim() ?? rawLine;
  if (empInfo.employmentType) current.employmentType = empInfo.employmentType;
  if (parts[1] && !current.location) {
    const partMode = extractWorkMode(parts.slice(1).join(', '));
    if (partMode.workMode && !current.workMode) current.workMode = partMode.workMode;
    current.location = partMode.cleaned;
  }
}

export function finalizeExperienceItem(
  current: WorkExperienceItem,
  paragraphs: string[],
): WorkExperienceItem {
  current.company = current.company || 'Organization (Confirm)';
  current.role = current.role || 'Role Title (Confirm)';
  const promoted = promoteParagraphsToHighlights(paragraphs, current.highlights);
  current.summary = promoted.summary;
  current.highlights = promoted.highlights;
  const roleCorpus = [current.summary, ...current.highlights].join(' ');
  current.technologies = extractRoleTechnologies(roleCorpus, current.technologies);
  applyExperienceWorkMode(current, roleCorpus);
  extractMetricsFromText(roleCorpus, current.metrics);
  return current;
}
