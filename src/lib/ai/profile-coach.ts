import { z } from 'zod';
import { AppLocaleSchema, type AppLocale } from '@/lib/i18n/locales';
import { generateStructuredJson, type ResolvedProvider } from './provider';

export const ProfileCoachRequestSchema = z.object({
  action: z.enum(['suggest-role-bullets', 'draft-summary', 'suggest-skills', 'polish-bullet']),
  locale: AppLocaleSchema.optional(),
  role: z.string().max(160).optional(),
  company: z.string().max(160).optional(),
  technologies: z.array(z.string().max(60)).max(25).optional(),
  existingSummary: z.string().max(1200).optional(),
  existingBullets: z.array(z.string().max(400)).max(15).optional(),
  userContext: z.string().max(600).optional(),
  bulletText: z.string().max(400).optional(),
  profileSnapshot: z.object({
    headline: z.string().max(200).optional(),
    summary: z.string().max(1500).optional(),
    roles: z.array(z.object({
      role: z.string().max(160),
      company: z.string().max(160),
      summary: z.string().max(600).optional(),
      highlights: z.array(z.string().max(300)).max(8).optional(),
      technologies: z.array(z.string().max(60)).max(15).optional(),
    })).max(12).optional(),
    skills: z.array(z.string().max(60)).max(60).optional(),
    education: z.array(z.object({ degree: z.string().max(160), institution: z.string().max(160) })).max(8).optional(),
  }).optional(),
});

export type ProfileCoachRequest = z.infer<typeof ProfileCoachRequestSchema>;
export type ProfileCoachAction = ProfileCoachRequest['action'];

export interface ProfileCoachResponse {
  action: ProfileCoachAction;
  mode: 'llm' | 'smart-local';
  providerUsed: ResolvedProvider;
  guidance: string;
  questions: string[];
  suggestions: string[];
  suggestedHeadline?: string;
}

const LlmCoachOutputSchema = z.object({
  guidance: z.string().min(4).max(500),
  questions: z.array(z.string().min(4).max(240)).min(1).max(4),
  suggestions: z.array(z.string().min(2).max(500)).min(1).max(8),
  suggestedHeadline: z.string().max(160).optional(),
});

interface LocaleCopy {
  lang: string;
  metric: string;
  roleFallback: string;
  verb: string;
  suffix: string;
  noSkills: string;
  g: Record<ProfileCoachAction, string>;
  q: Record<ProfileCoachAction, string[]>;
  bullets: [string, string, string];
  summaries: [string, string];
}

const COPY: Record<AppLocale, LocaleCopy> = {
  en: {
    lang: 'English', metric: '[add metric]', roleFallback: 'this role', verb: 'Delivered', suffix: ', contributing to [add metric]',
    noSkills: 'List the core tools, frameworks, or methods you used regularly.',
    g: { 'suggest-role-bullets': 'Turn real work into action + outcome bullets and replace placeholders with verified results.', 'draft-summary': 'Lead with your core role, verified strengths, and target focus without inventing metrics.', 'suggest-skills': 'Add only skills you genuinely used in real roles or projects.', 'polish-bullet': 'Start with a direct action verb and keep every detail strictly truthful.' },
    q: { 'suggest-role-bullets': ['What did you build, ship, or improve?', 'Which tools or teammates were involved?', 'What verified result followed?'], 'draft-summary': ['Which 2–3 strengths should stand out first?', 'What type of role are you targeting next?'], 'suggest-skills': ['Which detected tools can you discuss confidently?', 'Are any daily core tools still missing?'], 'polish-bullet': ['What direct action did you own?', 'Can you add one verified scope or outcome?'] },
    bullets: ['Delivered core {role} deliverables{atCompany}{usingTech}, supporting {metric}.', 'Collaborated across teams on {role} workflows, strengthening reliability and clarity ({metric}).', 'Maintained and improved production deliverables{usingTech} to consistent quality standards.'],
    summaries: ['{role} with hands-on experience{atCompany}{usingTech}. Focused on reliable delivery and practical problem solving.', 'Detail-oriented {role} experienced in {techList}, combining collaborative execution with steady quality improvement.'],
  },
  es: {
    lang: 'Spanish', metric: '[añadir métrica]', roleFallback: 'este puesto', verb: 'Lideré y entregué', suffix: ', logrando [añadir métrica]',
    noSkills: 'Añade las herramientas, tecnologías o metodologías clave que utilizaste.',
    g: { 'suggest-role-bullets': 'Convierte tu trabajo real en logros de acción y resultado; sustituye cada marcador por datos reales.', 'draft-summary': 'Empieza por tu rol principal, herramientas verificadas y enfoque profesional sin inventar cifras.', 'suggest-skills': 'Añade solo habilidades que hayas utilizado realmente en proyectos o puestos.', 'polish-bullet': 'Usa un verbo de acción directo y conserva solo hechos comprobables.' },
    q: { 'suggest-role-bullets': ['¿Qué construiste, entregaste o mejoraste?', '¿Con qué herramientas o equipos trabajaste?', '¿Qué resultado real se obtuvo?'], 'draft-summary': ['¿Qué 2 o 3 fortalezas quieres destacar primero?', '¿A qué tipo de rol apuntas ahora?'], 'suggest-skills': ['¿Qué herramientas detectadas dominas en entrevista?', '¿Falta alguna tecnología clave de tu día a día?'], 'polish-bullet': ['¿Cuál fue tu acción directa?', '¿Puedes incluir un alcance o resultado verificado?'] },
    bullets: ['Entregué soluciones clave como {role}{atCompany}{usingTech}, aportando {metric}.', 'Colaboré con equipos multidisciplinares en flujos de {role}, mejorando claridad y fiabilidad ({metric}).', 'Mantuve y optimicé entregables en producción{usingTech} siguiendo estándares de calidad.'],
    summaries: ['{role} con experiencia práctica{atCompany}{usingTech}. Enfocado en ejecución clara, entregas fiables y resolución de problemas.', '{role} con dominio de {techList}, orientado a la calidad y la colaboración entre equipos.'],
  },
  nl: {
    lang: 'Dutch', metric: '[voeg resultaat toe]', roleFallback: 'deze functie', verb: 'Realiseerde', suffix: ', met resultaat [voeg resultaat toe]',
    noSkills: 'Noteer de belangrijkste tools, frameworks of werkmethoden uit je ervaring.',
    g: { 'suggest-role-bullets': 'Zet je echte werk om in concrete actie-en-resultaatpunten en vervang placeholders door echte cijfers.', 'draft-summary': 'Begin met je kernrol, gebruikte tools en focus zonder resultaten te verzinnen.', 'suggest-skills': 'Voeg alleen vaardigheden toe die je daadwerkelijk in de praktijk hebt gebruikt.', 'polish-bullet': 'Start met een krachtig werkwoord en houd alle feiten strikt waarheidsgetrouw.' },
    q: { 'suggest-role-bullets': ['Wat heb je gebouwd, opgeleverd of verbeterd?', 'Met welke tools of teams werkte je samen?', 'Welk concreet resultaat leverde het op?'], 'draft-summary': ['Welke 2–3 sterke punten moeten direct opvallen?', 'Op wat voor functie richt je je?'], 'suggest-skills': ['Welke gevonden tools kun je goed toelichten?', 'Mis je nog belangrijke dagelijkse vaardigheden?'], 'polish-bullet': ['Welke directe actie nam jij?', 'Kun je één aantoonbare uitkomst of schaal toevoegen?'] },
    bullets: ['Leverde kernresultaten op als {role}{atCompany}{usingTech}, met impact op {metric}.', 'Werkte samen met collega’s aan {role}-processen voor hogere betrouwbaarheid ({metric}).', 'Onderhield en verbeterde bestaande oplossingen{usingTech} met oog voor kwaliteit.'],
    summaries: ['{role} met praktijkervaring{atCompany}{usingTech}. Gericht op betrouwbare oplevering en doordachte oplossingen.', 'Nauwkeurige {role} met ervaring in {techList}, sterk in samenwerking en kwaliteitsverbetering.'],
  },
  de: {
    lang: 'German', metric: '[Kennzahl ergänzen]', roleFallback: 'dieser Position', verb: 'Umgesetzt:', suffix: ' ([Kennzahl ergänzen])',
    noSkills: 'Ergänze die wichtigsten Tools, Technologien oder Methoden aus deiner Praxis.',
    g: { 'suggest-role-bullets': 'Formuliere reale Arbeit als klare Aktions- und Ergebnispunkte; ersetze Platzhalter durch echte Werte.', 'draft-summary': 'Starte mit deiner Kernrolle, belegten Kompetenzen und Zielrichtung ohne erfundene Zahlen.', 'suggest-skills': 'Füge nur Kenntnisse hinzu, die du tatsächlich in Projekten oder Rollen eingesetzt hast.', 'polish-bullet': 'Beginne mit einem aktiven Verb und bleibe bei überprüfbaren Fakten.' },
    q: { 'suggest-role-bullets': ['Was hast du aufgebaut, umgesetzt oder verbessert?', 'Welche Tools oder Teams waren beteiligt?', 'Welches nachweisbare Ergebnis entstand?'], 'draft-summary': ['Welche 2–3 Stärken sollen zuerst sichtbar sein?', 'Auf welche Zielrolle bewirbst du dich?'], 'suggest-skills': ['Welche erkannten Tools beherrschst du sicher?', 'Fehlen noch zentrale Fähigkeiten aus deinem Alltag?'], 'polish-bullet': ['Welche konkrete Aktion hast du übernommen?', 'Kannst du einen realen Umfang oder Effekt ergänzen?'] },
    bullets: ['Setzte zentrale Aufgaben als {role}{atCompany}{usingTech} um und unterstützte {metric}.', 'Arbeitete bereichsübergreifend an {role}-Abläufen und stärkte Qualität sowie Verlässlichkeit ({metric}).', 'Betreute und verfeinerte bestehende Lösungen{usingTech} nach hohen Qualitätsstandards.'],
    summaries: ['{role} mit praktischer Erfahrung{atCompany}{usingTech}. Fokus auf strukturierte Umsetzung und verlässliche Ergebnisse.', 'Sorgfältige(r) {role} mit Schwerpunkt {techList}, stark in Teamarbeit und kontinuierlicher Verbesserung.'],
  },
  fr: {
    lang: 'French', metric: '[ajouter un résultat]', roleFallback: 'ce poste', verb: 'Piloté et livré', suffix: ', contribuant à [ajouter un résultat]',
    noSkills: 'Listez les principaux outils, technologies ou méthodes utilisés en pratique.',
    g: { 'suggest-role-bullets': 'Transformez votre travail réel en points action + résultat et remplacez chaque repère par vos vrais chiffres.', 'draft-summary': 'Mettez en avant votre rôle clé, vos outils maîtrisés et votre cap sans inventer de métriques.', 'suggest-skills': 'Ajoutez uniquement les compétences réellement pratiquées en poste ou en projet.', 'polish-bullet': 'Commencez par un verbe d’action direct et restez strictement factuel.' },
    q: { 'suggest-role-bullets': ['Qu’avez-vous conçu, livré ou amélioré ?', 'Quels outils ou équipes étaient impliqués ?', 'Quel résultat concret en a découlé ?'], 'draft-summary': ['Quelles 2 ou 3 forces doivent ressortir en premier ?', 'Quel type de poste visez-vous ?'], 'suggest-skills': ['Quels outils détectés maîtrisez-vous en entretien ?', 'Manque-t-il des compétences clés de votre quotidien ?'], 'polish-bullet': ['Quelle action directe avez-vous menée ?', 'Pouvez-vous ajouter un périmètre ou résultat vérifié ?'] },
    bullets: ['Livré des réalisations clés en tant que {role}{atCompany}{usingTech}, contribuant à {metric}.', 'Collaboré avec les équipes sur les flux {role}, renforçant clarté et fiabilité ({metric}).', 'Maintenu et optimisé des fonctionnalités en production{usingTech} selon les standards qualité.'],
    summaries: ['{role} avec une expérience concrète{atCompany}{usingTech}. Axé sur une exécution fiable et la résolution de problèmes.', '{role} maîtrisant {techList}, alliant rigueur opérationnelle et collaboration transversale.'],
  },
};

const KNOWN_SKILLS = ['TypeScript', 'JavaScript', 'React', 'Next.js', 'Node.js', 'Tailwind CSS', 'HTML', 'CSS', 'Vue', 'Angular', 'Python', 'SQL', 'PostgreSQL', 'MongoDB', 'Docker', 'AWS', 'Git', 'GraphQL', 'REST', 'Figma', 'Playwright', 'Vitest', 'Java', 'C#', 'PHP', 'Laravel', 'WordPress'];
const WEAK_OPENING_REGEX = /^(?:was\s+)?(?:responsible\s+for|worked\s+on|helped\s+with|assisted\s+with|handled|duties\s+included|encargado\s+de|fui\s+responsable\s+de|verantwoordelijk\s+voor|verantwortlich\s+für|responsable\s+de)\s+/i;

function extractGroundedSkills(input: ProfileCoachRequest): string[] {
  const existing = new Set((input.profileSnapshot?.skills ?? []).map((s) => s.trim().toLowerCase()));
  const found: string[] = [];
  const add = (name: string) => {
    const clean = name.trim();
    if (!clean || existing.has(clean.toLowerCase())) return;
    existing.add(clean.toLowerCase());
    found.push(clean);
  };
  for (const tech of input.technologies ?? []) add(tech);
  for (const r of input.profileSnapshot?.roles ?? []) for (const t of r.technologies ?? []) add(t);
  const corpus = [input.existingSummary ?? '', input.userContext ?? '', ...(input.existingBullets ?? []), ...(input.profileSnapshot?.roles ?? []).flatMap((r) => [r.summary ?? '', ...(r.highlights ?? [])])].join(' ');
  for (const skill of KNOWN_SKILLS) {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(?:^|[^A-Za-z0-9])${escaped}(?=$|[^A-Za-z0-9])`, 'i').test(corpus)) add(skill);
  }
  return found.slice(0, 8);
}

function polishBullet(raw: string, copy: LocaleCopy): string[] {
  const clean = raw.trim().replace(/^[-•*]\s*/, '').replace(WEAK_OPENING_REGEX, `${copy.verb} `);
  const cap = clean ? `${clean.charAt(0).toUpperCase()}${clean.slice(1)}` : copy.roleFallback;
  const base = cap.endsWith('.') ? cap : `${cap}.`;
  return /\d+%|\$[\d,]+|\b\d{2,}\b/.test(base) ? [base] : [base, `${base.slice(0, -1)}${copy.suffix}.`];
}

function buildLocalCoachFallback(input: ProfileCoachRequest, locale: AppLocale): z.infer<typeof LlmCoachOutputSchema> {
  const copy = COPY[locale];
  const topRole = input.profileSnapshot?.roles?.[0];
  const role = (input.role || topRole?.role || copy.roleFallback).trim();
  const company = (input.company || topRole?.company || '').trim();
  const techs = [...(input.technologies ?? []), ...(input.profileSnapshot?.skills ?? [])].map((t) => t.trim()).filter(Boolean).slice(0, 4);
  const vars: Record<string, string> = { role, atCompany: company ? ` (${company})` : '', usingTech: techs.length ? ` (${techs.join(', ')})` : '', techList: techs.length ? techs.join(', ') : role, metric: copy.metric };
  const fill = (tpl: string) => tpl.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '').replace(/\s{2,}/g, ' ').trim();

  if (input.action === 'suggest-skills') {
    const detected = extractGroundedSkills(input);
    return { guidance: copy.g[input.action], questions: copy.q[input.action], suggestions: detected.length ? detected : [copy.noSkills] };
  }
  if (input.action === 'polish-bullet') {
    const src = input.bulletText || input.userContext || input.existingBullets?.[0] || role;
    return { guidance: copy.g[input.action], questions: copy.q[input.action], suggestions: polishBullet(src, copy) };
  }
  if (input.action === 'draft-summary') {
    const headline = input.profileSnapshot?.headline?.trim() || (techs.length ? `${role} · ${techs.slice(0, 2).join(' & ')}` : role);
    const summaries = copy.summaries.map(fill);
    if (input.userContext?.trim()) summaries[0] = `${summaries[0]} ${input.userContext.trim().replace(/\.?$/, '.')}`;
    return { guidance: copy.g[input.action], questions: copy.q[input.action], suggestions: summaries, suggestedHeadline: headline.slice(0, 140) };
  }
  const bullets = copy.bullets.map(fill);
  const ctxBullet = input.userContext?.trim() ? polishBullet(input.userContext, copy)[0] : undefined;
  if (ctxBullet) bullets[0] = ctxBullet;
  return { guidance: copy.g[input.action], questions: copy.q[input.action], suggestions: bullets };
}

export async function runProfileCoach(userId: string, input: ProfileCoachRequest): Promise<ProfileCoachResponse> {
  const locale: AppLocale = input.locale ?? 'en';
  const copy = COPY[locale];
  const systemPrompt = [
    `You are AtelierCV Profile Coach, an honest editorial career coach. Respond strictly in ${copy.lang} (${locale}).`,
    `FACT-SAFETY: NEVER invent fake companies, titles, credentials, tools, or metrics. Use "${copy.metric}" when numbers are unknown.`,
    'Return valid JSON: {"guidance": string, "questions": string[], "suggestions": string[], "suggestedHeadline"?: string}.',
  ].join('\n');

  const result = await generateStructuredJson({
    userId,
    systemPrompt,
    userPrompt: JSON.stringify({ ...input, locale }),
    schema: LlmCoachOutputSchema,
    deterministicBuilder: () => buildLocalCoachFallback(input, locale),
    temperature: 0.25,
  });
  return {
    action: input.action, mode: result.mode === 'llm' ? 'llm' : 'smart-local', providerUsed: result.providerUsed,
    guidance: result.data.guidance, questions: result.data.questions, suggestions: result.data.suggestions,
    ...(result.data.suggestedHeadline ? { suggestedHeadline: result.data.suggestedHeadline } : {}),
  };
}
