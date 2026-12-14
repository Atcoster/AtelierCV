import type { DeterministicCopyPack } from './copy-types';

export const COPY_NL: DeterministicCopyPack = {
  titleSuffix: 'Sollicitatiebrief',
  defaultCompany: 'Doelbedrijf',
  defaultRole: 'Doelfunctie',
  defaultCandidate: 'Sollicitant',
  defaultDeliveryFocus: 'richtte ik mij op aantoonbare impact',
  defaultDiscipline: 'mijn vakgebied',
  defaultCrossFunctional: 'multidisciplinaire uitvoering',
  salutationNamed: (n) => `Beste ${n},`,
  salutationCompany: (c) => `Geacht wervingsteam van ${c},`,
  salutationDefault: 'Geacht wervingsteam,',
  recipientCompanyTeam: (c) => `Wervingsteam ${c}`,
  signOff: {
    warm: 'Hartelijke groet,',
    executive: 'Hoogachtend,',
    concise: 'Vriendelijke groet,',
    default: 'Met vriendelijke groet,',
  },
  openingLeadRole: (role, company, h) => `In mijn rol als ${role} bij ${company} ${h}`,
  openingLeadSummaryFallback: (skills) => `Ik breng aantoonbare ervaring mee in ${skills}.`,
  openingConcise: (role, company, lead) =>
    `Graag solliciteer ik naar de functie van ${role} bij ${company}. ${lead}`,
  openingExecutive: (role, company, lead) =>
    `${lead} Het inzetten van die leiderschapservaring bij ${company} als ${role} sluit direct aan op waar ik de meeste strategische waarde lever.`,
  openingTechnical: (role, company, lead) =>
    `${lead} De investering van ${company} in de rol van ${role} sprak mij direct aan, omdat dit naadloos aansluit bij de systemen en meetbare resultaten waar ik graag aan bouw.`,
  openingPivot: (role, company, lead) =>
    `Ik zet bewust de stap naar de rol van ${role} bij ${company}, gesteund door aantoonbare resultaten die ik vanaf dag één kan inzetten. ${lead}`,
  openingWarm: (role, company, lead) =>
    `Ik bewonder het werk van ${company} al langere tijd en draag graag met mijn ervaring bij aan het team als ${role}. ${lead}`,
  openingEditorial: (role, company, lead) =>
    `${lead} Juist door die basis sprong de vacature voor ${role} bij ${company} er voor mij direct uit.`,
  bodyConnectorPivot: (role, company, clause) =>
    `Die overdraagbare kwaliteiten versterkte ik als ${role} bij ${company}: ${clause}`,
  bodyConnectorTech: (role, company, clause) =>
    `Eerder werkte ik als ${role} bij ${company} aan complexe uitdagingen: ${clause}`,
  bodyConnectorDefault: (role, company, clause) =>
    `Eerder als ${role} bij ${company}: ${clause}`,
  bodyKeywordsSuffix: (kw) =>
    ` In deze trajecten paste ik ${kw} toe om betrouwbare, meetbare resultaten te boeken.`,
  bodyKeywordsOnly: (kw) =>
    `Mijn aantoonbare achtergrond sluit nauw aan op jullie focus op ${kw}. Ik hecht waarde aan heldere communicatie, eigenaarschap en meetbare kwaliteit in productie.`,
  bodyProject: (name, summary) =>
    `Naast mijn kernrollen droeg ik bij aan ${name}${summary ? ` — ${summary}` : '.'}`,
  bodyCert: (name, issuer) =>
    `Daarnaast beschik ik over ${name}${issuer ? ` (${issuer})` : ''}, wat de zorgvuldigheid in mijn dagelijkse werk onderstreept.`,
  bodyFallback: (skills, company, role) =>
    `Met aantoonbare vaardigheden in ${skills} draag ik graag direct bij aan de doelen van ${company} in de rol van ${role}.`,
  closingConcise: (role, company) =>
    `Dank voor uw tijd. Ik ga graag kort in gesprek over hoe ik als ${role} bij ${company} waarde kan toevoegen.`,
  closingExecutive: (role, company) =>
    `Hartelijk dank voor uw overweging. Ik bespreek graag hoe mijn leiderschapservaring de prioriteiten van ${company} in de rol van ${role} kan ondersteunen.`,
  closingWarm: (role, company) =>
    `Veel dank voor uw tijd en aandacht. Ik maak heel graag kennis om te bespreken hoe ik het team van ${company} als ${role} kan versterken.`,
  closingDefault: (role, company) =>
    `Hartelijk dank voor uw tijd en overweging. Ik kijk ernaar uit om te bespreken hoe mijn ervaring ${company} kan ondersteunen in de rol van ${role}.`,
};

export const COPY_DE: DeterministicCopyPack = {
  titleSuffix: 'Anschreiben',
  defaultCompany: 'Zielunternehmen',
  defaultRole: 'Zielposition',
  defaultCandidate: 'Bewerber/in',
  defaultDeliveryFocus: 'lag mein Fokus auf messbarer Wirkung',
  defaultDiscipline: 'meinem Fachgebiet',
  defaultCrossFunctional: 'bereichsübergreifender Umsetzung',
  salutationNamed: (n) => `Sehr geehrte/r ${n},`,
  salutationCompany: (c) => `Sehr geehrtes Recruiting-Team von ${c},`,
  salutationDefault: 'Sehr geehrtes Recruiting-Team,',
  recipientCompanyTeam: (c) => `Recruiting-Team ${c}`,
  signOff: {
    warm: 'Herzliche Grüße,',
    executive: 'Hochachtungsvoll,',
    concise: 'Beste Grüße,',
    default: 'Mit freundlichen Grüßen,',
  },
  openingLeadRole: (role, company, h) => `In meiner Position als ${role} bei ${company}: ${h}`,
  openingLeadSummaryFallback: (skills) => `Ich bringe belegte Erfahrung in ${skills} mit.`,
  openingConcise: (role, company, lead) =>
    `Hiermit bewerbe ich mich auf die Position als ${role} bei ${company}. ${lead}`,
  openingExecutive: (role, company, lead) =>
    `${lead} Diese Führungserfahrung bei ${company} als ${role} einzubringen, entspricht genau den Aufgaben, in denen ich die höchste strategische Wirkung erziele.`,
  openingTechnical: (role, company, lead) =>
    `${lead} Die Ausschreibung von ${company} für die Position als ${role} hat mich sofort angesprochen, da sie direkt zu den Systemen und messbaren Ergebnissen passt, die ich gerne gestalte.`,
  openingPivot: (role, company, lead) =>
    `Ich gehe diesen Schritt gezielt in Richtung der Position als ${role} bei ${company}, gestützt auf nachweisbare Ergebnisse, die ich vom ersten Tag an einbringen kann. ${lead}`,
  openingWarm: (role, company, lead) =>
    `Ich schätze die Arbeit von ${company} seit Langem und möchte meine Erfahrung sehr gerne im Team als ${role} einbringen. ${lead}`,
  openingEditorial: (role, company, lead) =>
    `${lead} Genau deshalb ist mir die Position als ${role} bei ${company} unmittelbar aufgefallen.`,
  bodyConnectorPivot: (role, company, clause) =>
    `Diese übertragbaren Stärken konnte ich auch als ${role} bei ${company} unter Beweis stellen: ${clause}`,
  bodyConnectorTech: (role, company, clause) =>
    `Zuvor verantwortete ich als ${role} bei ${company} anspruchsvolle Umsetzungsprojekte: ${clause}`,
  bodyConnectorDefault: (role, company, clause) =>
    `Zuvor als ${role} bei ${company}: ${clause}`,
  bodyKeywordsSuffix: (kw) =>
    ` Dabei habe ich ${kw} eingesetzt, um verlässliche und messbare Ergebnisse zu liefern.`,
  bodyKeywordsOnly: (kw) =>
    `Mein belegtes Profil passt eng zu Ihrem Schwerpunkt auf ${kw}. Ich lege Wert auf klare Kommunikation, verbindliche Umsetzung und nachhaltige Qualität im Betrieb.`,
  bodyProject: (name, summary) =>
    `Über meine Kernaufgaben hinaus habe ich zu ${name} beigetragen${summary ? ` — ${summary}` : '.'}`,
  bodyCert: (name, issuer) =>
    `Zudem verfüge ich über ${name}${issuer ? ` (${issuer})` : ''}, was hohe Qualitätsstandards in meiner täglichen Arbeit unterstreicht.`,
  bodyFallback: (skills, company, role) =>
    `Mit nachgewiesenen Kompetenzen in ${skills} möchte ich direkt zu den Zielen von ${company} in der Position als ${role} beitragen.`,
  closingConcise: (role, company) =>
    `Vielen Dank für Ihre Zeit. Ich freue mich auf ein kurzes Gespräch darüber, wie ich als ${role} bei ${company} unterstützen kann.`,
  closingExecutive: (role, company) =>
    `Vielen Dank für Ihre Berücksichtigung. Gerne erörtere ich in einem Gespräch, wie meine Führungserfahrung die strategischen Ziele von ${company} als ${role} voranbringen kann.`,
  closingWarm: (role, company) =>
    `Herzlichen Dank für Ihre Zeit und Aufmerksamkeit. Ich freue mich sehr auf einen persönlichen Austausch darüber, wie ich das Team von ${company} als ${role} unterstützen kann.`,
  closingDefault: (role, company) =>
    `Vielen Dank für Ihre Zeit und Berücksichtigung. Ich freue mich auf die Gelegenheit, im Gespräch darzulegen, wie meine belegte Erfahrung ${company} als ${role} unterstützen kann.`,
};
