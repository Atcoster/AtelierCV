export interface PromptColorSwatch {
  id: string;
  label: string;
  keywords: RegExp;
  primary: string;
  accent: string;
  surface: string;
  headings: string;
  body: string;
  muted: string;
  borders: string;
  dividers: string;
}

export const PROMPT_COLOR_SWATCHES: readonly PromptColorSwatch[] = [
  { id: 'emerald', label: 'Emerald', keywords: /\b(?:emerald\s+green|forest\s+green|dark\s+green|emerald|forest|pine|green|verde|groen|gr[üu]n|vert)\b/gi,
    primary: '#1B4332', accent: '#15803D', surface: '#F2F7F4', headings: '#12261D', body: '#26302B', muted: '#5D6B63', borders: '#D5E3DB', dividers: '#C5D6CC' },
  { id: 'navy', label: 'Navy', keywords: /\b(?:navy\s+blue|azul\s+marino|navy|marine|marino|donkerblauw|dunkelblau|bleu\s+marine)\b/gi,
    primary: '#0F2744', accent: '#1D4ED8', surface: '#F1F5F9', headings: '#0B1D33', body: '#1E293B', muted: '#64748B', borders: '#CBD5E1', dividers: '#D6DFE8' },
  { id: 'royal', label: 'Royal Blue', keywords: /\b(?:royal\s+blue|cobalt\s+blue|royal|cobalt|sapphire|azure|blue|azul|blauw|blau|bleu)\b/gi,
    primary: '#1E3A8A', accent: '#2563EB', surface: '#EFF6FF', headings: '#172554', body: '#1E293B', muted: '#5B6B82', borders: '#DBEAFE', dividers: '#BFDBFE' },
  { id: 'burgundy', label: 'Burgundy', keywords: /\b(?:burgundy|oxblood|wine|maroon|claret|borgo[ñn]a|bordeaux|weinrot)\b/gi,
    primary: '#6B1D2F', accent: '#9F1239', surface: '#FBF5F6', headings: '#2A1017', body: '#332428', muted: '#735B61', borders: '#E9D5DA', dividers: '#DFC3CA' },
  { id: 'crimson', label: 'Crimson', keywords: /\b(?:crimson|ruby|scarlet|red|rojo|roja|rood|rot|rouge)\b/gi,
    primary: '#881337', accent: '#DC2626', surface: '#FEF2F2', headings: '#3B0A14', body: '#331D21', muted: '#7A5960', borders: '#FECACA', dividers: '#FCA5A5' },
  { id: 'gold', label: 'Gold', keywords: /\b(?:rose\s+gold|gold|amber|ochre|dorado|dorada|oro|goud|d'or)\b/gi,
    primary: '#78350F', accent: '#C58B2A', surface: '#FAF6F0', headings: '#1C1917', body: '#292524', muted: '#78716C', borders: '#E7DDD0', dividers: '#D6C8B8' },
  { id: 'terracotta', label: 'Terracotta', keywords: /\b(?:terracotta|copper|bronze|rust|sienna|cobre|bronce|koper|kupfer)\b/gi,
    primary: '#7C2D12', accent: '#B5633A', surface: '#FDF5F1', headings: '#2B1810', body: '#3B271F', muted: '#7A6359', borders: '#EBD7CE', dividers: '#DEC2B5' },
  { id: 'teal', label: 'Teal', keywords: /\b(?:teal|cyan|turquoise|aqua|ocean|turquesa|turkoois|t[üu]rkis|petrol)\b/gi,
    primary: '#0F4C5C', accent: '#0E7C94', surface: '#F0F9FB', headings: '#0C2D36', body: '#1F3A42', muted: '#5A7680', borders: '#CBE4EB', dividers: '#B9D8E0' },
  { id: 'coral', label: 'Coral', keywords: /\b(?:coral|orange|vermilion|tangerine|naranja|oranje)\b/gi,
    primary: '#9A3412', accent: '#EA580C', surface: '#FFF7F2', headings: '#241712', body: '#362620', muted: '#7A655D', borders: '#F0DCD2', dividers: '#E3C8BB' },
  { id: 'purple', label: 'Purple', keywords: /\b(?:purple|plum|indigo|aubergine|morado|morada|paars|lila)\b/gi,
    primary: '#3730A3', accent: '#6D28D9', surface: '#F5F3FF', headings: '#1E1B4B', body: '#2E2A4A', muted: '#646182', borders: '#DDD6FE', dividers: '#C4B5FD' },
  { id: 'lavender', label: 'Violet', keywords: /\b(?:lavender|violet|lilac|lavanda|violett|violette)\b/gi,
    primary: '#4C1D95', accent: '#7C3AED', surface: '#F6F4FF', headings: '#261447', body: '#352A4D', muted: '#6C6285', borders: '#E2DCFA', dividers: '#CFC4F5' },
  { id: 'pink', label: 'Rose', keywords: /\b(?:pink|rose|magenta|blush|fuchsia|rosa|roze)\b/gi,
    primary: '#9D174D', accent: '#DB2777', surface: '#FDF2F8', headings: '#3B0D22', body: '#3B2330', muted: '#7D5C6C', borders: '#FBCFE8', dividers: '#F9A8D4' },
  { id: 'charcoal', label: 'Charcoal', keywords: /\b(?:charcoal|black|monochrome|noir|obsidian|graphite|negro|negra|zwart|schwarz)\b/gi,
    primary: '#18181B', accent: '#3F3F46', surface: '#F7F7F8', headings: '#09090B', body: '#27272A', muted: '#63636B', borders: '#E4E4E7', dividers: '#D4D4D8' },
  { id: 'slate', label: 'Slate', keywords: /\b(?:slate\s+gr[ae]y|slate|steel|silver|grey|gray|gris|grijs|grau|pizarra)\b/gi,
    primary: '#334155', accent: '#475569', surface: '#F8FAFC', headings: '#0F172A', body: '#334155', muted: '#64748B', borders: '#E2E8F0', dividers: '#CBD5E1' },
  { id: 'sage', label: 'Sage', keywords: /\b(?:sage\s+green|olive\s+green|mint\s+green|sage|olive|moss|mint|menta|oliva|olijf|oliv|salvia)\b/gi,
    primary: '#365314', accent: '#4D7C0F', surface: '#F4F7F0', headings: '#1A2E05', body: '#2D3624', muted: '#626D58', borders: '#D8E3CE', dividers: '#C6D6B8' },
  { id: 'sand', label: 'Sand', keywords: /\b(?:sand|cream|ivory|beige|champagne|crema|marfil|arena|zand|sable)\b/gi,
    primary: '#57534E', accent: '#B8956A', surface: '#FAF7F2', headings: '#1C1917', body: '#292524', muted: '#78716C', borders: '#E8E0D5', dividers: '#DDD2C4' },
  { id: 'espresso', label: 'Espresso', keywords: /\b(?:espresso|brown|chocolate|coffee|mocha|marr[óo]n|caf[ée]|bruin|braun)\b/gi,
    primary: '#3E2723', accent: '#8D5B4C', surface: '#F8F4F2', headings: '#231614', body: '#362724', muted: '#75635F', borders: '#E6DAD6', dividers: '#D8C6C0' },
  { id: 'sky', label: 'Sky', keywords: /\b(?:sky\s+blue|ice\s+blue|sky|cerulean|ice|celeste|cielo|hemelsblauw|himmelblau|ciel)\b/gi,
    primary: '#0369A1', accent: '#0284C7', surface: '#F0F9FF', headings: '#0C4A6E', body: '#1E3A4C', muted: '#5A788A', borders: '#BAE6FD', dividers: '#93D5FA' },
  { id: 'yellow', label: 'Saffron', keywords: /\b(?:yellow|mustard|saffron|lemon|amarillo|amarilla|geel|gelb|jaune)\b/gi,
    primary: '#854D0E', accent: '#D97706', surface: '#FEFCE8', headings: '#291B07', body: '#3B2F1E', muted: '#786B55', borders: '#FDE68A', dividers: '#FCD34D' },
];

export interface FontMatchRule {
  font: string;
  role: 'heading' | 'body' | 'mono';
  pairedWith: string;
  pattern: RegExp;
}

export const PROMPT_FONT_RULES: readonly FontMatchRule[] = [
  { font: 'Plus Jakarta Sans', role: 'body', pairedWith: 'Newsreader', pattern: /\b(?:plus\s+jakarta\s+sans|plus\s+jakarta|jakarta)\b/gi },
  { font: 'JetBrains Mono', role: 'mono', pairedWith: 'IBM Plex Sans', pattern: /\b(?:jetbrains\s+mono|jetbrains)\b/gi },
  { font: 'Source Sans 3', role: 'body', pairedWith: 'Cormorant Garamond', pattern: /\b(?:source\s+sans\s+3|source\s+sans)\b/gi },
  { font: 'IBM Plex Sans', role: 'body', pairedWith: 'Space Grotesk', pattern: /\b(?:ibm\s+plex\s+sans|ibm\s+plex)\b/gi },
  { font: 'Playfair Display', role: 'heading', pairedWith: 'DM Sans', pattern: /\b(?:playfair\s+display|playfair)\b/gi },
  { font: 'Libre Baskerville', role: 'heading', pairedWith: 'Source Sans 3', pattern: /\b(?:libre\s+baskerville|baskerville)\b/gi },
  { font: 'Space Grotesk', role: 'heading', pairedWith: 'IBM Plex Sans', pattern: /\b(?:space\s+grotesk)\b/gi },
  { font: 'Cormorant Garamond', role: 'heading', pairedWith: 'Plus Jakarta Sans', pattern: /\b(?:cormorant\s+garamond|cormorant|garamond)\b/gi },
  { font: 'Instrument Serif', role: 'heading', pairedWith: 'Inter', pattern: /\b(?:instrument\s+serif|instrument)\b/gi },
  { font: 'Bodoni Moda', role: 'heading', pairedWith: 'Work Sans', pattern: /\b(?:bodoni\s+moda|bodoni)\b/gi },
  { font: 'Bricolage Grotesque', role: 'heading', pairedWith: 'Inter', pattern: /\b(?:bricolage\s+grotesque|bricolage)\b/gi },
  { font: 'DM Sans', role: 'body', pairedWith: 'Playfair Display', pattern: /\b(?:dm\s+sans)\b/gi },
  { font: 'Work Sans', role: 'body', pairedWith: 'Bodoni Moda', pattern: /\b(?:work\s+sans)\b/gi },
  { font: 'Fira Code', role: 'mono', pairedWith: 'IBM Plex Sans', pattern: /\b(?:fira\s+code|fira)\b/gi },
  { font: 'Newsreader', role: 'heading', pairedWith: 'Plus Jakarta Sans', pattern: /\bnewsreader\b/gi },
  { font: 'Merriweather', role: 'heading', pairedWith: 'Inter', pattern: /\bmerriweather\b/gi },
  { font: 'Montserrat', role: 'heading', pairedWith: 'Plus Jakarta Sans', pattern: /\bmontserrat\b/gi },
  { font: 'Fraunces', role: 'heading', pairedWith: 'Manrope', pattern: /\bfraunces\b/gi },
  { font: 'Cinzel', role: 'heading', pairedWith: 'Lato', pattern: /\bcinzel\b/gi },
  { font: 'Syne', role: 'heading', pairedWith: 'Outfit', pattern: /\bsyne\b/gi },
  { font: 'Sora', role: 'heading', pairedWith: 'Inter', pattern: /\bsora\b/gi },
  { font: 'Outfit', role: 'heading', pairedWith: 'Manrope', pattern: /\boutfit\b/gi },
  { font: 'Urbanist', role: 'heading', pairedWith: 'Inter', pattern: /\burbanist\b/gi },
  { font: 'Archivo', role: 'heading', pairedWith: 'Inter', pattern: /\barchivo\b/gi },
  { font: 'Manrope', role: 'body', pairedWith: 'Fraunces', pattern: /\bmanrope\b/gi },
  { font: 'Figtree', role: 'body', pairedWith: 'Sora', pattern: /\bfigtree\b/gi },
  { font: 'Poppins', role: 'heading', pairedWith: 'Inter', pattern: /\bpoppins\b/gi },
  { font: 'Raleway', role: 'heading', pairedWith: 'Lato', pattern: /\braleway\b/gi },
  { font: 'Roboto', role: 'body', pairedWith: 'Montserrat', pattern: /\broboto\b/gi },
  { font: 'Lora', role: 'heading', pairedWith: 'Plus Jakarta Sans', pattern: /\blora\b/gi },
  { font: 'Lato', role: 'body', pairedWith: 'Cinzel', pattern: /\blato\b/gi },
  { font: 'Inter', role: 'body', pairedWith: 'Sora', pattern: /(?<![-\w])inter(?![-\w])/gi },
];

export interface FontMoodRule {
  pattern: RegExp;
  headingFont: string;
  bodyFont: string;
  monoFont?: string;
}

export const PROMPT_FONT_MOODS: readonly FontMoodRule[] = [
  { pattern: /\b(?:luxury|vogue|fashion|lujo|couture)\b/i, headingFont: 'Bodoni Moda', bodyFont: 'Work Sans' },
  { pattern: /\b(?:magazine|editorial\s+serif|literary|revista)\b/i, headingFont: 'Fraunces', bodyFont: 'Manrope' },
  { pattern: /\b(?:avant[\s-]?garde|futuristic|experimental)\b/i, headingFont: 'Syne', bodyFont: 'Outfit' },
  { pattern: /\b(?:design\s+studio|playful|creative\s+studio)\b/i, headingFont: 'Bricolage Grotesque', bodyFont: 'Inter' },
  { pattern: /\b(?:geometric\s+sans|geometric|startup|saas)\b/i, headingFont: 'Outfit', bodyFont: 'Manrope' },
  { pattern: /\b(?:classic\s+serif|legal|traditional|law\s+firm|notary)\b/i, headingFont: 'Cormorant Garamond', bodyFont: 'Source Sans 3' },
  { pattern: /\b(?:architectural|roman|monumental)\b/i, headingFont: 'Cinzel', bodyFont: 'Lato' },
  { pattern: /\b(?:mono(?:space)?|developer|terminal|code)\b/i, headingFont: 'Fira Code', bodyFont: 'IBM Plex Sans', monoFont: 'Fira Code' },
  { pattern: /\b(?:sans[\s-]?serif|modern\s+sans|sans\s+only)\b/i, headingFont: 'Sora', bodyFont: 'Inter' },
  { pattern: /(?<!sans[\s-])\bserif\b/i, headingFont: 'Newsreader', bodyFont: 'Plus Jakarta Sans' },
];

export const HEADER_STYLE_RULES = [
  [/\b(full[\s-]?bleed banner|top banner|hero banner|banner header|cabecera banner)\b/i, 'full-bleed-banner'],
  [/\b(two[\s-]?tone banner|split banner)\b/i, 'two-tone-banner'],
  [/\b(full[\s-]?width band|header band|dark header band)\b/i, 'full-width-band'],
  [/\b(left stripe|accent stripe|vertical stripe)\b/i, 'left-stripe'],
  [/\b(monogram|initials badge)\b/i, 'monogram-badge'],
  [/\b(boxed header|framed header|bordered header)\b/i, 'boxed-border'],
  [/\b(split contact|contact bar)\b/i, 'split-contact-bar'],
  [/\b(masthead|editorial header|newspaper header)\b/i, 'masthead-rule'],
  [/\b(ribbon header|ribbon accent)\b/i, 'ribbon-accent'],
] as const;

export const SIDEBAR_STYLE_RULES = [
  [/\b(dark sidebar|dark rail|dark left|dark right|full-bleed dark|barra lateral oscura|columna oscura|zijbalk donker)\b/i, 'full-bleed-dark'],
  [/\b(tinted sidebar|soft sidebar|colored sidebar|pastel sidebar|barra lateral suave)\b/i, 'tinted'],
  [/\b(clean sidebar|white sidebar|light sidebar|minimal sidebar|barra lateral blanca)\b/i, 'clean'],
] as const;

export const DIVIDER_STYLE_RULES = [
  [/\b(double[\s-]?rule|double line|doble l[íi]nea)\b/i, 'double-rule'], [/\b(accent bar|thick bar|barra de acento)\b/i, 'accent-bar'],
  [/\b(accent pip|pip divider|dot divider)\b/i, 'accent-pip'], [/\b(no dividers|without dividers|clean space|sin l[íi]neas|sin divisores)\b/i, 'clean-space'],
  [/\b(hairline|thin rule|thin line|subtle line)\b/i, 'hairline'],
] as const;

export const SKILL_STYLE_RULES = [
  [/\b(skill pills?|pills?|chips|tags|badges|pastillas|etiquetas)\b/i, 'subtle-pills'], [/\b(progress bars?|skill bars?|competence bars?|barras de habilidades|barras|bars|balken)\b/i, 'competence-bars'],
  [/\b(dot meters?|skill dots?|dots|puntos)\b/i, 'dot-meter'], [/\b(sliders?|knobs?|knob sliders?)\b/i, 'knob-slider'],
  [/\b(skill grid|compact grid|cuadr[íi]cula)\b/i, 'compact-grid'], [/\b(comma[\s-]?separated|inline skills|plain skills|lista simple)\b/i, 'inline-comma'],
] as const;

export const BULLET_STYLE_RULES = [
  [/\b(chevron bullets?|chevrons?|arrows?)\b/i, 'chevron'], [/\b(dash bullets?|dashes|guiones)\b/i, 'dash'],
  [/\b(square bullets?|squares?|cuadrados)\b/i, 'square'], [/\b(check bullets?|checkmarks?|ticks?|checks?)\b/i, 'check'], [/\b(disc bullets?|round bullets?|circle bullets?)\b/i, 'disc'],
] as const;

export const SIDEBAR_POS_RULES = [
  [/\b(no sidebar|without sidebar|sin barra lateral|sans barre lat[ée]rale)\b/i, 'none'],
  [/\b(left sidebar|sidebar on (?:the )?left|left rail|left column|barra lateral izquierda|columna izquierda|linker zijbalk|linke spalte|barre lat[ée]rale gauche)\b/i, 'left'],
  [/\b(right sidebar|sidebar on (?:the )?right|right rail|right column|barra lateral derecha|columna derecha|rechter zijbalk|rechte spalte|barre lat[ée]rale droite)\b/i, 'right'],
] as const;

export const PHOTO_FRAME_RULES = [
  [/\b(no photo|without photo|no picture|sin foto|zonder foto|ohne foto|sans photo)\b/i, 'none'],
  [/\b(circle photo|round photo|circular photo|avatar circular|foto circular)\b/i, 'circle'],
  [/\b(rounded photo|rounded square|foto redondeada)\b/i, 'rounded'], [/\b(square photo|foto cuadrada)\b/i, 'square'],
] as const;

export const ALIGNMENT_RULES = [
  [/\b(center(?:ed)? alignment|center(?:ed)? header|center(?:ed)? text|centered|centrado|gecentreerd|zentriert|centr[ée])\b/i, 'center'],
  [/\b(justified|justify text|justificado)\b/i, 'justify'], [/\b(left[\s-]?aligned|flush left|alineado a la izquierda)\b/i, 'left'],
] as const;

export const HEADING_TRANSFORM_RULES = [
  [/\b(uppercase headings?|all caps|may[úu]sculas)\b/i, 'uppercase'],
  [/\b(title case|capitalize headings?)\b/i, 'capitalize'], [/\b(sentence case|lowercase headings?|no uppercase|normal case)\b/i, 'none'],
] as const;
