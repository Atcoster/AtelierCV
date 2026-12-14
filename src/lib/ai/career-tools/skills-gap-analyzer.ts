import type { CareerProfile } from '@/types';
import type { AppLocale } from '@/lib/i18n/locales';
import { matchesBoundaryTerm } from '@/lib/ats/ats-analyzer';
import { analyzeVacancy } from '@/lib/intelligence/vacancy-analyzer';
import { normalizeSkillCanonical } from '@/lib/profile-match-keys';
import { pickLocalized, resolveToolLocale } from './locale-helpers';
import type { SkillsGapEvidenceItem, SkillsGapResult, SkillsGapTierStats } from './types';

interface GapCopy {
  skillsInventory: string;
  headlineSource: string;
  summarySource: string;
  projectPrefix: string;
  certPrefix: string;
  reinforcePartial: (items: string) => string;
  addressMissingMust: (items: string) => string;
  considerNice: (items: string) => string;
  leadVerified: (items: string) => string;
}

const GAP_COPY: Record<AppLocale, GapCopy> = {
  en: {
    skillsInventory: 'Skills inventory', headlineSource: 'Headline', summarySource: 'Professional Summary', projectPrefix: 'Project', certPrefix: 'Certification',
    reinforcePartial: (s) => `Reinforce partial matches (${s}) by adding concrete project or role bullets showing where you applied them.`,
    addressMissingMust: (s) => `Evaluate missing must-have requirements (${s}): only add skills you genuinely possess, or plan targeted upskilling before applying.`,
    considerNice: (s) => `Optional differentiators (${s}): highlight adjacent experience if applicable.`,
    leadVerified: (s) => `Lead your summary and top experience bullets with your strongest verified matches: ${s}.`,
  },
  es: {
    skillsInventory: 'Lista de habilidades', headlineSource: 'Titular', summarySource: 'Resumen Profesional', projectPrefix: 'Proyecto', certPrefix: 'Certificación',
    reinforcePartial: (s) => `Refuerza coincidencias parciales (${s}) añadiendo logros concretos donde aplicaste estas habilidades.`,
    addressMissingMust: (s) => `Evalúa requisitos imprescindibles faltantes (${s}): añade solo habilidades reales o planifica formación específica.`,
    considerNice: (s) => `Diferenciadores opcionales (${s}): destaca experiencia afín si corresponde.`,
    leadVerified: (s) => `Destaca al inicio de tu resumen y experiencia tus coincidencias verificadas: ${s}.`,
  },
  nl: {
    skillsInventory: 'Vaardighedenlijst', headlineSource: 'Koptekst', summarySource: 'Professionele Samenvatting', projectPrefix: 'Project', certPrefix: 'Certificering',
    reinforcePartial: (s) => `Versterk gedeeltelijke matches (${s}) met concrete project- of rolresultaten die het gebruik aantonen.`,
    addressMissingMust: (s) => `Beoordeel ontbrekende kernvereisten (${s}): voeg alleen echte vaardigheden toe of plan gerichte bijscholing.`,
    considerNice: (s) => `Optionele pluspunten (${s}): benadruk relevante neven-ervaring indien van toepassing.`,
    leadVerified: (s) => `Plaats je sterkste geverifieerde matches vooraan in je samenvatting en werkervaring: ${s}.`,
  },
  de: {
    skillsInventory: 'Kompetenzliste', headlineSource: 'Profiltitel', summarySource: 'Kurzprofil', projectPrefix: 'Projekt', certPrefix: 'Zertifizierung',
    reinforcePartial: (s) => `Stärke Teilübereinstimmungen (${s}) durch konkrete Projekt- oder Berufserfolge.`,
    addressMissingMust: (s) => `Prüfe fehlende Kernanforderungen (${s}): ergänze nur echte Kenntnisse oder plane gezielte Weiterbildung.`,
    considerNice: (s) => `Optionale Pluspunkte (${s}): hebe angrenzende Erfahrungen hervor, falls vorhanden.`,
    leadVerified: (s) => `Stelle deine stärksten bestätigten Übereinstimmungen in Kurzprofil und Berufserfahrung voran: ${s}.`,
  },
  fr: {
    skillsInventory: 'Inventaire des compétences', headlineSource: 'Titre', summarySource: 'Résumé Professionnel', projectPrefix: 'Projet', certPrefix: 'Certification',
    reinforcePartial: (s) => `Renforcez les correspondances partielles (${s}) avec des réalisations concrètes en poste ou projet.`,
    addressMissingMust: (s) => `Évaluez les prérequis manquants (${s}) : n’ajoutez que des compétences réelles ou planifiez une montée en compétence.`,
    considerNice: (s) => `Atouts optionnels (${s}) : mettez en avant toute expérience connexe pertinente.`,
    leadVerified: (s) => `Mettez en avant vos correspondances vérifiées dès le résumé et vos expériences clés : ${s}.`,
  },
};

function dedupeTermsCanonical(terms: string[], excludeKeys = new Set<string>()): string[] {
  const seen = new Set<string>(excludeKeys);
  const out: string[] = [];
  for (const term of terms) {
    const trimmed = term.trim();
    const key = trimmed ? normalizeSkillCanonical(trimmed).key : '';
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

function summarizeStats(items: SkillsGapEvidenceItem[], tier: 'must-have' | 'nice-to-have'): SkillsGapTierStats {
  const subset = items.filter((i) => i.tier === tier);
  return {
    verified: subset.filter((i) => i.status === 'verified').length,
    partial: subset.filter((i) => i.status === 'partial').length,
    missing: subset.filter((i) => i.status === 'missing').length,
    total: subset.length,
  };
}

/** Analyzes verified, partial, and missing skills across must-have and nice-to-have job tiers. */
export async function analyzeSkillsGap(input: {
  profile: CareerProfile;
  jobDescription: string;
  targetRole?: string;
  locale?: AppLocale;
}): Promise<SkillsGapResult> {
  const copy = pickLocalized(resolveToolLocale(input.locale), GAP_COPY);
  const vacancy = await analyzeVacancy({ jobDescription: input.jobDescription, jobTitle: input.targetRole, profile: input.profile });
  const mustHave = dedupeTermsCanonical([...vacancy.requiredSkills, ...vacancy.certifications]);
  const mustKeys = new Set(mustHave.map((t) => normalizeSkillCanonical(t).key));
  const niceToHave = dedupeTermsCanonical([...vacancy.preferredSkills, ...vacancy.softSkills], mustKeys);

  const skillEntries = input.profile.skills.map((s) => ({
    rawLower: s.name.toLowerCase(),
    normKey: normalizeSkillCanonical(s.name).key,
  }));
  const bodySources = [
    { source: copy.headlineSource, lower: input.profile.headline.toLowerCase() },
    { source: copy.summarySource, lower: input.profile.summary.toLowerCase() },
    ...input.profile.workExperience.map((w) => ({
      source: `${w.role} (${w.company})`,
      lower: [w.role, w.summary, ...w.highlights, ...w.technologies, ...w.metrics].join(' ').toLowerCase(),
    })),
    ...input.profile.projects.map((p) => ({
      source: `${copy.projectPrefix}: ${p.name}`,
      lower: [p.name, p.summary, ...p.highlights, ...p.technologies].join(' ').toLowerCase(),
    })),
    ...input.profile.certifications.map((c) => ({
      source: `${copy.certPrefix}: ${c.name}`,
      lower: `${c.name} ${c.issuer}`.toLowerCase(),
    })),
  ].filter((s) => s.lower.trim().length > 0);

  const evaluateTerm = (term: string, tier: 'must-have' | 'nice-to-have'): SkillsGapEvidenceItem => {
    const canon = normalizeSkillCanonical(term);
    const inSkills = skillEntries.some(
      (s) => s.normKey === canon.key || matchesBoundaryTerm(s.rawLower, term) || (canon.isAliased && matchesBoundaryTerm(s.rawLower, canon.display)),
    );
    const bodyMatch = bodySources.find(
      (b) => matchesBoundaryTerm(b.lower, term) || (canon.isAliased && matchesBoundaryTerm(b.lower, canon.display)),
    );
    if (inSkills && bodyMatch) return { skill: term, tier, status: 'verified', evidenceSource: bodyMatch.source };
    if (inSkills || bodyMatch) return { skill: term, tier, status: 'partial', evidenceSource: bodyMatch ? bodyMatch.source : copy.skillsInventory };
    return { skill: term, tier, status: 'missing' };
  };

  const evidenceItems = [...mustHave.map((t) => evaluateTerm(t, 'must-have')), ...niceToHave.map((t) => evaluateTerm(t, 'nice-to-have'))];
  const verifiedMatches = evidenceItems.filter((i) => i.status === 'verified').map((i) => i.skill);
  const partialEvidence = evidenceItems.filter((i) => i.status === 'partial').map((i) => i.skill);
  const missingSkills = evidenceItems.filter((i) => i.status === 'missing').map((i) => i.skill);
  const mustHaveStats = summarizeStats(evidenceItems, 'must-have');
  const niceToHaveStats = summarizeStats(evidenceItems, 'nice-to-have');

  const coveragePercent = Math.round(((verifiedMatches.length + partialEvidence.length * 0.5) / Math.max(1, evidenceItems.length)) * 100);
  const ratio = (st: SkillsGapTierStats) => (st.total > 0 ? (st.verified + st.partial * 0.5) / st.total : 1);
  const weightedScore =
    mustHaveStats.total > 0 && niceToHaveStats.total > 0
      ? Math.round((ratio(mustHaveStats) * 0.75 + ratio(niceToHaveStats) * 0.25) * 100)
      : Math.round((mustHaveStats.total > 0 ? ratio(mustHaveStats) : niceToHaveStats.total > 0 ? ratio(niceToHaveStats) : 1) * 100);

  const missingMust = evidenceItems.filter((i) => i.tier === 'must-have' && i.status === 'missing').map((i) => i.skill);
  const missingNice = evidenceItems.filter((i) => i.tier === 'nice-to-have' && i.status === 'missing').map((i) => i.skill);
  const actionPlan: string[] = [];
  if (partialEvidence.length > 0) actionPlan.push(copy.reinforcePartial(partialEvidence.slice(0, 4).join(', ')));
  if (missingMust.length > 0) actionPlan.push(copy.addressMissingMust(missingMust.slice(0, 4).join(', ')));
  else if (missingNice.length > 0) actionPlan.push(copy.considerNice(missingNice.slice(0, 4).join(', ')));
  if (verifiedMatches.length > 0) actionPlan.push(copy.leadVerified(verifiedMatches.slice(0, 4).join(', ')));

  return { targetRole: vacancy.jobTitle, verifiedMatches, partialEvidence, missingSkills, coveragePercent, weightedScore, mustHaveStats, niceToHaveStats, evidenceItems, actionPlan };
}
