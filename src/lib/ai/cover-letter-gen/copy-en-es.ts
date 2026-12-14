import type { DeterministicCopyPack } from './copy-types';

export const COPY_EN: DeterministicCopyPack = {
  titleSuffix: 'Cover Letter',
  defaultCompany: 'Target Company',
  defaultRole: 'Target Role',
  defaultCandidate: 'Candidate',
  defaultDeliveryFocus: 'I focused on high-impact delivery',
  defaultDiscipline: 'my core discipline',
  defaultCrossFunctional: 'cross-functional execution',
  salutationNamed: (n) => `Dear ${n},`,
  salutationCompany: (c) => `Dear ${c} Hiring Team,`,
  salutationDefault: 'Dear Hiring Team,',
  recipientCompanyTeam: (c) => `${c} Hiring Team`,
  signOff: {
    warm: 'Warm regards,',
    executive: 'Respectfully,',
    concise: 'Best regards,',
    default: 'Sincerely,',
  },
  openingLeadRole: (role, company, h) => `In my role as ${role} at ${company}, ${h}`,
  openingLeadSummaryFallback: (skills) => `I bring verified experience in ${skills}.`,
  openingConcise: (role, company, lead) =>
    `I am writing to apply for the ${role} position at ${company}. ${lead}`,
  openingExecutive: (role, company, lead) =>
    `${lead} Bringing that executive track record to ${company} as ${role} aligns directly with where I deliver the highest strategic leverage.`,
  openingTechnical: (role, company, lead) =>
    `${lead} Seeing ${company} invest in the ${role} role caught my attention immediately because it maps directly to the systems and measurable outcomes I enjoy building.`,
  openingPivot: (role, company, lead) =>
    `I am stepping purposefully toward the ${role} opportunity at ${company}, anchored by verified results I can apply from day one. ${lead}`,
  openingWarm: (role, company, lead) =>
    `I have long admired the work ${company} is doing and would love to bring my experience to the ${role} team. ${lead}`,
  openingEditorial: (role, company, lead) =>
    `${lead} That foundation is why the ${role} opportunity at ${company} immediately stood out to me.`,
  bodyConnectorPivot: (role, company, clause) =>
    `Those transferable strengths were reinforced as ${role} at ${company}, where ${clause}`,
  bodyConnectorTech: (role, company, clause) =>
    `Earlier as ${role} at ${company}, I tackled complex execution challenges where ${clause}`,
  bodyConnectorDefault: (role, company, clause) =>
    `Previously as ${role} at ${company}, ${clause}`,
  bodyKeywordsSuffix: (kw) =>
    ` Across these engagements, I have applied ${kw} to deliver measurable, reliable outcomes.`,
  bodyKeywordsOnly: (kw) =>
    `My verified background aligns closely with your focus on ${kw}. I prioritize clear communication, accountable execution, and measurable results that hold up in production.`,
  bodyProject: (name, summary) =>
    `Beyond my core roles, I contributed to ${name}${summary ? ` — ${summary}` : '.'}`,
  bodyCert: (name, issuer) =>
    `I also hold ${name}${issuer ? ` (${issuer})` : ''}, reinforcing rigorous standards across my daily work.`,
  bodyFallback: (skills, company, role) =>
    `With verified skills in ${skills}, I would welcome the chance to contribute directly to ${company}'s goals for the ${role} role.`,
  closingConcise: (role, company) =>
    `Thank you for your time. I would welcome a quick conversation about how I can contribute as ${role} at ${company}.`,
  closingExecutive: (role, company) =>
    `Thank you for your consideration. I would appreciate the opportunity to discuss how my leadership experience can support ${company}'s priorities in the ${role} role.`,
  closingWarm: (role, company) =>
    `Thank you so much for your time and consideration. I would genuinely enjoy connecting to talk through how I can support the ${company} team as ${role}.`,
  closingDefault: (role, company) =>
    `Thank you for your time and consideration. I look forward to discussing how my verified experience can support ${company} in the ${role} role.`,
};

export const COPY_ES: DeterministicCopyPack = {
  titleSuffix: 'Carta de Presentación',
  defaultCompany: 'Empresa Objetivo',
  defaultRole: 'Puesto Objetivo',
  defaultCandidate: 'Candidato/a',
  defaultDeliveryFocus: 'me centré en resultados de alto impacto',
  defaultDiscipline: 'mi especialidad principal',
  defaultCrossFunctional: 'ejecución transversal',
  salutationNamed: (n) => `Estimado/a ${n},`,
  salutationCompany: (c) => `Estimado equipo de selección de ${c},`,
  salutationDefault: 'Estimado equipo de selección,',
  recipientCompanyTeam: (c) => `Equipo de Selección de ${c}`,
  signOff: {
    warm: 'Un cordial saludo,',
    executive: 'Respetuosamente,',
    concise: 'Cordialmente,',
    default: 'Atentamente,',
  },
  openingLeadRole: (role, company, h) => `En mi etapa como ${role} en ${company}, ${h}`,
  openingLeadSummaryFallback: (skills) => `Aporto experiencia verificada en ${skills}.`,
  openingConcise: (role, company, lead) =>
    `Me dirijo a ustedes para presentar mi candidatura al puesto de ${role} en ${company}. ${lead}`,
  openingExecutive: (role, company, lead) =>
    `${lead} Aportar esa trayectoria directiva a ${company} como ${role} encaja directamente con los entornos donde genero mayor impacto estratégico.`,
  openingTechnical: (role, company, lead) =>
    `${lead} Ver la apuesta de ${company} por el puesto de ${role} llamó de inmediato mi atención porque se alinea con los sistemas y resultados medibles que disfruto construir.`,
  openingPivot: (role, company, lead) =>
    `Doy este paso con determinación hacia la oportunidad de ${role} en ${company}, respaldado por resultados verificados aplicables desde el primer día. ${lead}`,
  openingWarm: (role, company, lead) =>
    `Admiro desde hace tiempo la labor que realiza ${company} y me encantaría aportar mi experiencia al equipo como ${role}. ${lead}`,
  openingEditorial: (role, company, lead) =>
    `${lead} Esa base explica por qué la oportunidad de ${role} en ${company} destacó de inmediato para mí.`,
  bodyConnectorPivot: (role, company, clause) =>
    `Esas fortalezas transferibles se consolidaron como ${role} en ${company}, donde ${clause}`,
  bodyConnectorTech: (role, company, clause) =>
    `Anteriormente, como ${role} en ${company}, abordé retos técnicos complejos en los que ${clause}`,
  bodyConnectorDefault: (role, company, clause) =>
    `Previamente como ${role} en ${company}, ${clause}`,
  bodyKeywordsSuffix: (kw) =>
    ` En estas iniciativas apliqué ${kw} para lograr resultados fiables y medibles.`,
  bodyKeywordsOnly: (kw) =>
    `Mi trayectoria verificada se alinea estrechamente con su enfoque en ${kw}. Priorizo la comunicación clara, la responsabilidad en la ejecución y resultados medibles en producción.`,
  bodyProject: (name, summary) =>
    `Más allá de mis funciones principales, participé en ${name}${summary ? ` — ${summary}` : '.'}`,
  bodyCert: (name, issuer) =>
    `También cuento con la certificación ${name}${issuer ? ` (${issuer})` : ''}, que respalda el rigor de mi trabajo diario.`,
  bodyFallback: (skills, company, role) =>
    `Con competencias verificadas en ${skills}, me gustaría contribuir directamente a los objetivos de ${company} en el puesto de ${role}.`,
  closingConcise: (role, company) =>
    `Gracias por su tiempo. Estaré encantado de mantener una breve conversación sobre cómo aportar como ${role} en ${company}.`,
  closingExecutive: (role, company) =>
    `Gracias por su consideración. Agradecería la oportunidad de comentar cómo mi experiencia de liderazgo puede impulsar las prioridades de ${company} como ${role}.`,
  closingWarm: (role, company) =>
    `Muchas gracias por su tiempo y atención. Me encantaría conversar sobre cómo puedo apoyar al equipo de ${company} en el puesto de ${role}.`,
  closingDefault: (role, company) =>
    `Gracias por su tiempo y consideración. Quedo a su disposición para conversar sobre cómo mi experiencia verificada puede apoyar a ${company} como ${role}.`,
};
