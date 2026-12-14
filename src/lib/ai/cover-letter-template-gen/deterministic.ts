import type { CoverLetterTone, CustomCoverLetterLayoutStyle } from '@/types';
import type {
  GenerateAiCoverLetterTemplateInput,
  LlmCoverLetterTemplateDraft,
} from './types';

interface ArchetypeRule {
  pattern: RegExp;
  tone: CoverLetterTone;
  layoutStyle: CustomCoverLetterLayoutStyle;
  defaultColor: string;
  fontPairing: string;
  archetypeName: string;
  openingGuidance: string;
  bodyGuidance: string;
  closingGuidance: string;
}

const ARCHETYPE_RULES: readonly ArchetypeRule[] = [
  {
    pattern: /\b(startup|founder|short|fast|punchy|brief|1-minute|concise|seed)\b/,
    tone: 'concise',
    layoutStyle: 'minimal',
    defaultColor: '#0F4C81',
    fontPairing: 'Inter + DM Sans',
    archetypeName: 'Founder Brief',
    openingGuidance:
      'Lead in two sharp sentences naming the role and your highest-signal verified outcome—zero filler or clichés.',
    bodyGuidance:
      'Use one crisp proof paragraph linking concrete verified shipping velocity, metrics, and ownership directly to the team’s goals.',
    closingGuidance:
      'Close in two direct sentences inviting a short conversation at their convenience.',
  },
  {
    pattern: /\b(executive|vp|director|chief|head of|board|c-suite|leadership|strategy)\b/,
    tone: 'executive',
    layoutStyle: 'executive',
    defaultColor: '#1E293B',
    fontPairing: 'Libre Baskerville + IBM Plex Sans',
    archetypeName: 'Executive Strategy Brief',
    openingGuidance:
      'Open with strategic leadership scope and a verified organizational outcome aligned to the company’s next chapter.',
    bodyGuidance:
      'Focus on verified P&L, cross-functional alignment, scaling teams, and high-leverage decisions rather than tactical checklists.',
    closingGuidance:
      'Conclude with composed executive authority, inviting a discussion with leadership or the search committee.',
  },
  {
    pattern: /\b(engineer|developer|software|tech|data|ai|ml|devops|architect|builder|product)\b/,
    tone: 'technical',
    layoutStyle: 'modern-split',
    defaultColor: '#0F4C81',
    fontPairing: 'Space Grotesk + Inter',
    archetypeName: 'Technical Builder',
    openingGuidance:
      'Start by connecting a verified technical architecture or shipped system directly to the engineering problems in this role.',
    bodyGuidance:
      'Structure body paragraphs as challenge → verified execution → measurable result, citing only confirmed stack and projects.',
    closingGuidance:
      'End crisply with readiness to walk through system trade-offs, code quality, and collaborative execution.',
  },
  {
    pattern: /\b(bold|creative|design|brand|agency|art|studio|editorial|magazine|portfolio)\b/,
    tone: 'editorial',
    layoutStyle: 'bold-header',
    defaultColor: '#7C2D12',
    fontPairing: 'Playfair Display + DM Sans',
    archetypeName: 'Bold Studio Narrative',
    openingGuidance:
      'Open with an expressive, specific point of view on craft anchored in a real verified project or shipped body of work.',
    bodyGuidance:
      'Weave verified creative problem-solving, collaboration with product/brand partners, and tangible impact into vivid, restrained prose.',
    closingGuidance:
      'Close with memorable warmth and an invitation to share relevant work examples in conversation.',
  },
  {
    pattern: /\b(warm|referral|friendly|human|nonprofit|health|care|teacher|education|community)\b/,
    tone: 'warm-collaborative',
    layoutStyle: 'editorial',
    defaultColor: '#3F6212',
    fontPairing: 'Lora + Source Sans 3',
    archetypeName: 'Warm Mission Letter',
    openingGuidance:
      'Open with genuine human warmth, connecting shared values and admiration for the team to your verified track record.',
    bodyGuidance:
      'Highlight verified collaboration, empathy in execution, and measurable people or mission outcomes.',
    closingGuidance:
      'Wrap up appreciatively with a friendly, low-pressure invitation to talk further.',
  },
  {
    pattern: /\b(pivot|switch|transition|career change|new field)\b/,
    tone: 'editorial',
    layoutStyle: 'bold-header',
    defaultColor: '#3730A3',
    fontPairing: 'Lora + Source Sans 3',
    archetypeName: 'Transferable Pivot',
    openingGuidance:
      'Frame your transition with clarity and pride, anchoring your motivation in verified strengths that transfer directly.',
    bodyGuidance:
      'Map verified accomplishments, certifications, and projects explicitly onto the target role’s core responsibilities.',
    closingGuidance:
      'Reaffirm your fresh cross-functional perspective and invite a conversation on immediate contributions.',
  },
];

const COLOR_CUE_MAP: ReadonlyArray<readonly [RegExp, string]> = [
  [/\b(navy|cobalt|ocean|blue|sapphire|tech)\b/, '#0F4C81'],
  [/\b(forest|emerald|pine|green|sage|botanical)\b/, '#1B4332'],
  [/\b(terracotta|rust|amber|warm|clay|burnt|orange|copper)\b/, '#9A3412'],
  [/\b(burgundy|wine|crimson|maroon|plum|ruby)\b/, '#7F1D1D'],
  [/\b(teal|cyan|clinical|health|medical)\b/, '#115E59'],
  [/\b(indigo|violet|creative|studio|brand)\b/, '#3730A3'],
  [/\b(charcoal|black|minimal|swiss|monochrome|slate|graphite)\b/, '#1E293B'],
  [/\b(olive|moss|referral|friendly|earth)\b/, '#3F6212'],
];

function pickAccentColorFromPrompt(promptLower: string, fallback: string): string {
  for (const [pattern, hex] of COLOR_CUE_MAP) {
    if (pattern.test(promptLower)) return hex;
  }
  return fallback;
}

/** Builds a deterministic cover letter template draft from prompt keywords and optional target role/tone. */
export function buildDeterministicCoverLetterTemplate(
  input: GenerateAiCoverLetterTemplateInput,
): LlmCoverLetterTemplateDraft {
  const rawPrompt = input.prompt.trim();
  const promptLower = `${rawPrompt} ${input.targetRole ?? ''}`.toLowerCase();
  const matched = ARCHETYPE_RULES.find((rule) => rule.pattern.test(promptLower));

  const tone: CoverLetterTone = input.tone ?? matched?.tone ?? 'editorial';
  const layoutStyle: CustomCoverLetterLayoutStyle = matched?.layoutStyle ?? 'editorial';
  const defaultColor = matched?.defaultColor ?? '#1B4332';
  const fontPairing = matched?.fontPairing ?? 'Newsreader + Plus Jakarta Sans';
  const archetypeName = matched?.archetypeName ?? 'Atelier Custom Editorial';
  const openingGuidance =
    matched?.openingGuidance ??
    'Open with a clear, grounded narrative hook connecting your strongest verified milestone directly to the role and organization.';
  const bodyGuidance =
    matched?.bodyGuidance ??
    'Develop 1–2 tightly focused paragraphs pairing verified roles, projects, and measurable outcomes with the role’s core priorities.';
  const closingGuidance =
    matched?.closingGuidance ??
    'Close with calm confidence and a clear, respectful invitation to discuss how your experience supports the team.';

  const accentColor = pickAccentColorFromPrompt(promptLower, defaultColor);
  const roleSuffix = input.targetRole?.trim()
    ? ` for ${input.targetRole.trim().slice(0, 36)}`
    : '';
  const name = `${archetypeName}${roleSuffix}`.slice(0, 90);
  const snippet = rawPrompt.slice(0, 140);
  const description = `Custom ${layoutStyle} layout with a ${tone} voice tailored to: ${snippet}${
    rawPrompt.length > 140 ? '…' : ''
  }`.slice(0, 320);

  return {
    name,
    description,
    tone,
    layoutStyle,
    accentColor,
    fontPairing,
    openingGuidance,
    bodyGuidance,
    closingGuidance,
  };
}
