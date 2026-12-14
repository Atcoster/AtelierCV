import {
  CVDesignConfigSchema,
  type CareerProfile,
  type CVDesignConfig,
} from '@/types';
import type { AppLocale } from '@/lib/i18n/locales';
import { evaluateAtsCompatibility } from '@/lib/ats';
import { analyzeCvContentQuality } from '@/lib/ats/content-checker';
import { detectProfileDiagnostics } from '@/lib/parsers/profile-reconstructor';
import { pickLocalized, resolveToolLocale } from './locale-helpers';
import type {
  CategoryBreakdownCounts,
  CvQualityAuditOptions,
  CvQualityAuditResult,
} from './types';

interface QualityCopy {
  quantified: (pct: number) => string;
  summary: string;
  skills: string;
  wordCount: (words: number) => string;
  noCliches: string;
}

const QUALITY_COPY: Record<AppLocale, QualityCopy> = {
  en: {
    quantified: (pct) => `Includes quantified metrics (${pct}% of experience bullets).`,
    summary: 'Clear professional summary present.',
    skills: 'Well-populated skills inventory for ATS matching.',
    wordCount: (w) => `Balanced word count (${w} words) suited for a crisp 1–2 page CV.`,
    noCliches: 'Free of generic CV clichés and hollow buzzwords.',
  },
  es: {
    quantified: (pct) => `Incluye métricas cuantificadas (${pct}% de los logros).`,
    summary: 'Resumen profesional claro incluido.',
    skills: 'Inventario de habilidades completo para coincidencia ATS.',
    wordCount: (w) => `Extensión equilibrada (${w} palabras) ideal para un CV de 1–2 páginas.`,
    noCliches: 'Libre de clichés genéricos y frases vacías.',
  },
  nl: {
    quantified: (pct) => `Bevat meetbare resultaten (${pct}% van de werkervaringspunten).`,
    summary: 'Duidelijke professionele samenvatting aanwezig.',
    skills: 'Goed gevulde vaardighedenlijst voor ATS-matching.',
    wordCount: (w) => `Gebalanceerd woordenaantal (${w} woorden) voor een strak CV van 1–2 pagina’s.`,
    noCliches: 'Vrij van algemene CV-clichés en holle modewoorden.',
  },
  de: {
    quantified: (pct) => `Enthält messbare Kennzahlen (${pct}% der Tätigkeits-Bullets).`,
    summary: 'Klares Kurzprofil vorhanden.',
    skills: 'Gut gepflegte Kompetenzliste für ATS-Abgleich.',
    wordCount: (w) => `Ausgewogener Umfang (${w} Wörter) für einen präzisen 1–2-seitigen Lebenslauf.`,
    noCliches: 'Frei von generischen Floskeln und Modewörtern.',
  },
  fr: {
    quantified: (pct) => `Inclut des résultats chiffrés (${pct}% des réalisations).`,
    summary: 'Résumé professionnel clair présent.',
    skills: 'Inventaire de compétences solide pour l’analyse ATS.',
    wordCount: (w) => `Volume équilibré (${w} mots) adapté à un CV net de 1 à 2 pages.`,
    noCliches: 'Sans clichés génériques ni formules creuses.',
  },
};

function computeGrade(score: number): 'A' | 'B' | 'C' | 'D' {
  if (score >= 85) return 'A';
  if (score >= 70) return 'B';
  if (score >= 55) return 'C';
  return 'D';
}

/** Runs a deterministic 27-point ATS + content quality audit with optional job alignment. */
export function auditCvQuality(
  profile: CareerProfile,
  designConfig?: CVDesignConfig,
  options?: CvQualityAuditOptions,
): CvQualityAuditResult {
  const locale = resolveToolLocale(options?.locale);
  const copy = pickLocalized(locale, QUALITY_COPY);
  const diagnostics = detectProfileDiagnostics(profile);
  const resolvedDesign = designConfig ?? CVDesignConfigSchema.parse({});
  const { report } = evaluateAtsCompatibility({
    profile,
    designConfig: resolvedDesign,
    jobAnalysis: options?.jobAnalysis,
    targetRole: options?.targetRole,
  });

  const needsContentFallback =
    !report.contentMetrics || report.contentMetrics.weakVerbsFound.length > 0;
  const contentFallback = needsContentFallback
    ? analyzeCvContentQuality(profile, report.contentMetrics?.wordCount)
    : null;

  const metrics = report.contentMetrics ?? {
    ...contentFallback!.metrics,
    passedChecks: report.checks.filter((c) => c.status === 'pass').length,
    totalChecks: report.checks.length,
  };
  const weakVerbFindings = contentFallback?.weakVerbFindings ?? [];

  const strengths: string[] = [];
  if (profile.workExperience.some((w) => w.metrics.length > 0) || metrics.quantifiedBulletPercent >= 40) {
    strengths.push(copy.quantified(metrics.quantifiedBulletPercent));
  }
  if (profile.summary.trim().length >= 60) strengths.push(copy.summary);
  if (profile.skills.length >= 5) strengths.push(copy.skills);
  if (metrics.wordCount >= 220 && metrics.wordCount <= 950) strengths.push(copy.wordCount(metrics.wordCount));
  if (metrics.clichesFound.length === 0) strengths.push(copy.noCliches);

  const errorCount = diagnostics.filter((d) => d.severity === 'error').length;
  const warnCount = diagnostics.filter((d) => d.severity === 'warning').length;
  const rawScore = Math.round(
    report.score * 0.6 +
      Math.max(35, 100 - errorCount * 15 - warnCount * 6 - weakVerbFindings.length * 4) * 0.4,
  );
  const score = Math.max(25, Math.min(100, rawScore));

  const categoryBreakdown: Record<string, CategoryBreakdownCounts> = {};
  for (const check of report.checks) {
    const bucket = (categoryBreakdown[check.category] ??= { pass: 0, warn: 0, fail: 0 });
    bucket[check.status] += 1;
  }

  const checkRecs = report.checks
    .filter((c) => c.status !== 'pass' && c.recommendation)
    .map((c) => c.recommendation as string);
  const diagnosticRecs = diagnostics.map((d) => d.suggestion).filter((s): s is string => Boolean(s));
  const recommendations = Array.from(new Set([...checkRecs, ...diagnosticRecs])).slice(0, 10);

  return {
    score,
    grade: computeGrade(score),
    estimatedPages: Math.max(1, Math.min(3, Math.ceil(metrics.wordCount / 480))),
    wordCount: metrics.wordCount,
    bulletCount: metrics.bulletCount,
    quantifiedBulletPercent: metrics.quantifiedBulletPercent,
    avgBulletWords: metrics.avgBulletWords,
    clichesFound: metrics.clichesFound,
    repeatedWords: metrics.repeatedWords,
    weakVerbsFound: metrics.weakVerbsFound,
    readabilityLabel: metrics.readabilityLabel,
    passedChecks: metrics.passedChecks,
    totalChecks: metrics.totalChecks,
    checks: report.checks,
    categoryBreakdown,
    diagnostics,
    weakVerbFindings,
    strengths,
    recommendations,
    disclaimer: report.disclaimer,
    matchedKeywords: report.matchedKeywords,
    missingKeywords: report.missingKeywords,
    keywordCoveragePercent: report.keywordCoveragePercent,
  };
}
