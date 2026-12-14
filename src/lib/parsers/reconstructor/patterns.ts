export type SectionBucket =
  | 'header'
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'certifications'
  | 'languages'
  | 'projects'
  | 'volunteer'
  | 'recommendations'
  | 'publications'
  | 'awards'
  | 'speaking'
  | 'interests'
  | 'strengths'
  | 'achievements';

export const SECTION_PATTERNS: Array<{ bucket: SectionBucket; regex: RegExp }> = [
  {
    bucket: 'summary',
    regex:
      /^(summary|professional summary|executive summary|profile|about|about me|career objective|objective|overview|profil|über mich|kurzprofil|zusammenfassung|à propos|résumé|profil professionnel|acerca de|perfil|resumen|over mij|profiel|samenvatting)$/i,
  },
  {
    bucket: 'experience',
    regex:
      /^(experience|work experience|professional experience|employment|employment history|career history|work history|berufserfahrung|beruflicher werdegang|werdegang|praxiserfahrung|expérience|expérience professionnelle|expériences|parcours professionnel|experiencia|experiencia laboral|experiencia profesional|werkervaring|ervaring)$/i,
  },
  {
    bucket: 'education',
    regex:
      /^(education|academic background|academic history|qualifications|degrees|ausbildung|studium|bildungsweg|bildung|formation|études|éducation|educación|formación|formación académica|opleiding|opleidingen|onderwijs)$/i,
  },
  {
    bucket: 'skills',
    regex:
      /^(skills|core competencies|competencies|technical skills|top skills|key skills|technologies|areas of expertise|kenntnisse|fähigkeiten|kompetenzen|fachkompetenzen|it-kenntnisse|top-kenntnisse|compétences|compétences techniques|compétences clés|principales compétences|habilidades|aptitudes|aptitudes principales|conocimientos|vaardigheden|belangrijkste vaardigheden|competenties)$/i,
  },
  {
    bucket: 'certifications',
    regex:
      /^(certifications|licenses & certifications|licenses and certifications|certificates|credentials|zertifikate|zertifizierungen|lizenzen & zertifikate|licences et certifications|certificaciones|licencias y certificaciones|certificaten|certificeringen)$/i,
  },
  {
    bucket: 'languages',
    regex:
      /^(languages|language proficiency|spoken languages|sprachen|sprachkenntnisse|langues|idiomas|talen|taalkennis)$/i,
  },
  {
    bucket: 'projects',
    regex:
      /^(projects|selected projects|key projects|open source|portfolio|projekte|ausgewählte projekte|projets|proyectos|projecten)$/i,
  },
  {
    bucket: 'volunteer',
    regex:
      /^(volunteer|volunteering|volunteer experience|community|civic involvement|ehrenamt|ehrenamtliches engagement|bénévolat|voluntariado|vrijwilligerswerk)$/i,
  },
  {
    bucket: 'recommendations',
    regex:
      /^(recommendations|endorsements|testimonials|references|empfehlungen|referenzen|recommandations|recomendaciones|aanbevelingen)$/i,
  },
  {
    bucket: 'publications',
    regex:
      /^(publications|selected publications|papers|articles|publikationen|veröffentlichungen|publicaciones|publicaties)$/i,
  },
  {
    bucket: 'awards',
    regex:
      /^(awards|honors|honors-awards|honors & awards|auszeichnungen|preise|ehrungen|distinctions|prix|premios|reconocimientos|onderscheidingen)$/i,
  },
  {
    bucket: 'speaking',
    regex:
      /^(speaking|talks|conferences|presentations|vorträge|konferenzen|conférences|charlas|presentaties)$/i,
  },
  {
    bucket: 'interests',
    regex:
      /^(interests|hobbies|hobbies & interests|personal interests|interessen|hobbys|centres d'intérêt|loisirs|intereses|interesses)$/i,
  },
  {
    bucket: 'strengths',
    regex:
      /^(strengths|core strengths|key strengths|stärken|points forts|fortalezas|sterke punten)$/i,
  },
  {
    bucket: 'achievements',
    regex:
      /^(key achievements|achievements|accomplishments|highlights|erfolge|réalisations|logros|prestaties)$/i,
  },
];

const MONTH_PATTERN =
  '(?:Jan(?:uar|uary|vier|uari)?|Feb(?:ruar|ruary|rero|ruari)?|Fév(?:rier)?|Mar(?:ch|s|zo)?|Mär(?:z)?|Mrt|Maart|Apr(?:il)?|Avr(?:il)?|Abr(?:il)?|May|Mai|Mayo|Mei|Jun(?:e|i|io)?|Juin|Jul(?:y|i|io)?|Juil(?:let)?|Aug(?:ust|usto)?|Août|Ago(?:sto)?|Sep(?:t(?:ember|embre|iembre)?)?|Oct(?:ober|obre|ubre)?|Okt(?:ober)?|Nov(?:ember|embre|iembre)?|Dec(?:ember|embre)?|Dez(?:ember)?|Déc(?:embre)?|Dic(?:iembre)?)';

const DATE_TOKEN_PATTERN = `(?:${MONTH_PATTERN}\\s+\\d{4}|\\d{1,2}\\.\\d{1,2}\\.\\d{4}|\\d{1,2}\\.\\d{4}|\\d{4}-\\d{2}|\\d{1,2}\\/\\d{4}|\\d{4})`;

const PRESENT_TOKEN_PATTERN =
  "(?:Present|Current|Now|Ongoing|Heute|Aktuell|Bis heute|Présent|Aujourd'hui|Actuel|Actualidad|Presente|Heden|Nu)";

export const DATE_RANGE_REGEX = new RegExp(
  `(${DATE_TOKEN_PATTERN})\\s*(?:[-–—]|to|bis|au|à|a|tot)\\s*(${PRESENT_TOKEN_PATTERN}|${DATE_TOKEN_PATTERN})`,
  'i',
);

export const SINGLE_DATE_REGEX = new RegExp(
  `\\b((?:${MONTH_PATTERN})\\s+\\d{4}|\\d{1,2}\\.\\d{1,2}\\.\\d{4}|\\d{1,2}\\.\\d{4}|\\d{4}-\\d{2}|\\d{1,2}\\/\\d{4}|(?:19|20)\\d{2})\\b`,
  'i',
);

export const PRESENT_ONLY_REGEX = new RegExp(`^${PRESENT_TOKEN_PATTERN}$`, 'i');

export const ROLE_TITLE_HINT_REGEX =
  /\b(Engineer|Manager|Director|Designer|Developer|Lead|Analyst|Architect|Consultant|Specialist|Scientist|Officer|Coordinator|Administrator|President|VP|Head|Advisor|Recruiter|Associate|Intern|Fellow|Professor|Researcher|Technician)\b/i;

export const COMPANY_HINT_REGEX =
  /\b(?:inc\.?|ltd\.?|llc|llp|gmbh|b\.?v\.?|n\.?v\.?|corp\.?|ag|s\.?a\.?|s\.?l\.?|co\.?|plc|company|group|labs|studio|technologies|systems|solutions|digital|agency|partners|cloud|creative|builders)\b/i;

export const EMPLOYMENT_TYPE_REGEX =
  /\b(Full-time|Part-time|Contract|Freelance|Internship|Self-employed|Apprenticeship|Temporary|Seasonal|Vollzeit|Teilzeit|Freiberuflich|Praktikum|Temps plein|Temps partiel|Tiempo completo)\b/i;

export const DURATION_ONLY_REGEX =
  /^\s*(?:(?:Full-time|Part-time|Contract|Freelance|Internship|Self-employed)\s*[·|]\s*)?(?:\d+\s+(?:yrs?|years?|Jahre?)(?:\s+\d+\s+(?:mos?|months?|Monate?))?|\d+\s+(?:mos?|months?|Monate?))\s*$/i;

export const PROFICIENCY_ONLY_REGEX =
  /^(?:Native or bilingual proficiency|Full professional proficiency|Professional working proficiency|Limited working proficiency|Elementary proficiency|Competencia bilingüe o nativa|Competencia profesional completa|Competencia básica profesional|Competencia básica limitada|Competencia elemental|Moedertaal of tweetalig|Volledige professionele vaardigheid|Professionele werkvaardigheid|Beperkte werkvaardigheid|Elementaire vaardigheid|Compétence bilingue ou natale|Compétence professionnelle complète|Compétence professionnelle limitée|Notions|Native|Bilingual|Fluent|Nativo|Fluido|Moedertaal|Vloeiend|Muttersprache|Verhandlungssicher|Fließend|Courant|Natif|A1|A2|B1|B2|C1|C2)$/i;
