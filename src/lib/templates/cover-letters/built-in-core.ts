import type { CoverLetterTemplate } from './types';

export const BUILT_IN_CORE_TEMPLATES: CoverLetterTemplate[] = [
  {
    id: 'editorial-classic',
    name: 'Editorial Classic',
    description:
      'Refined serif masthead with double archival rules and a balanced three-paragraph story.',
    tone: 'editorial',
    layoutStyle: 'editorial',
    accentColor: '#1B4332',
    fontPairing: 'Newsreader + Plus Jakarta Sans',
    openingGuidance:
      'Open with a grounded, high-craft hook tying your signature verified career accomplishment directly to the company mission and target role.',
    bodyGuidance:
      'Present 1–2 tightly structured paragraphs connecting verified past roles, measurable outcomes, and core domain skills to the team priorities.',
    closingGuidance:
      'Close with calm editorial poise, expressing genuine enthusiasm to discuss how your track record supports the team.',
    bestFor: 'Product, design, publishing, consulting, and generalist leadership',
  },
  {
    id: 'executive-brief',
    name: 'Executive Brief',
    description:
      'Crisp leadership ribbon header with an impact-first strategic narrative built for senior decision-makers.',
    tone: 'executive',
    layoutStyle: 'executive',
    accentColor: '#1E293B',
    fontPairing: 'Libre Baskerville + IBM Plex Sans',
    openingGuidance:
      'Lead immediately with executive scope, business impact, and strategic alignment to the organization’s next stage of growth.',
    bodyGuidance:
      'Structure body paragraphs around organizational outcomes, cross-functional leadership, and quantified verified milestones rather than daily tasks.',
    closingGuidance:
      'End with a decisive, respectful invitation for a strategic conversation with leadership or the hiring committee.',
    bestFor: 'VP, Director, Head of Function, Principal, and Staff roles',
  },
  {
    id: 'modern-tech',
    name: 'Modern Builder',
    description:
      'Clean architectural left accent stripe paired with a sharp problem-solution-metrics narrative.',
    tone: 'technical',
    layoutStyle: 'modern-split',
    accentColor: '#0F4C81',
    fontPairing: 'Space Grotesk + Inter',
    openingGuidance:
      'Open cleanly by connecting a verified technical or product shipping milestone directly to the engineering or product challenges of the role.',
    bodyGuidance:
      'Follow a crisp problem → action → verified outcome cadence, highlighting concrete systems, tools, and technologies strictly present in the career profile.',
    closingGuidance:
      'Close concisely with forward momentum and readiness to discuss architecture, execution, and team impact.',
    bestFor: 'Software engineering, data, DevOps, AI/ML, and technical product roles',
  },
  {
    id: 'career-switcher',
    name: 'Career Pivot',
    description:
      'Confident full-width header framing that bridges transferable proof and clear role motivation cleanly.',
    tone: 'editorial',
    layoutStyle: 'bold-header',
    accentColor: '#7C2D12',
    fontPairing: 'Lora + Source Sans 3',
    openingGuidance:
      'Open with clarity and conviction about why you are stepping into this target role, anchored in verified strengths that carry straight across.',
    bodyGuidance:
      'Translate verified achievements, projects, and credentials into direct evidence of readiness for the target role’s core responsibilities—without apologizing for a non-linear path.',
    closingGuidance:
      'Reaffirm your motivated perspective and invite a conversation on how your cross-disciplinary background adds immediate value.',
    bestFor: 'Industry transitions, role pivots, and multidisciplinary specialists',
  },
  {
    id: 'warm-referral',
    name: 'Warm Referral',
    description:
      'Human, conversational opening paired with shared-mission storytelling and grounded personal warmth.',
    tone: 'warm-collaborative',
    layoutStyle: 'editorial',
    accentColor: '#3F6212',
    fontPairing: 'Playfair Display + DM Sans',
    openingGuidance:
      'Open warmly and personally, highlighting genuine admiration for the team’s craft or culture alongside your relevant verified background.',
    bodyGuidance:
      'Emphasize collaborative delivery, mentoring or stakeholder alignment, and tangible verified outcomes achieved with cross-functional partners.',
    closingGuidance:
      'Close with approachable gratitude and a warm, low-friction invitation to connect.',
    bestFor: 'Referrals, mission-driven teams, healthcare, education, and people-first orgs',
  },
  {
    id: 'concise-pitch',
    name: 'Concise 1-Minute Pitch',
    description:
      'Ultra-crisp Swiss minimal framing with three tight paragraphs engineered for busy founders and recruiters.',
    tone: 'concise',
    layoutStyle: 'minimal',
    accentColor: '#334155',
    fontPairing: 'Inter + DM Sans',
    openingGuidance:
      'State the target role and your single strongest verified proof point in two brisk, zero-fluff sentences.',
    bodyGuidance:
      'Deliver one compact, high-signal paragraph pairing your most relevant verified outcomes and core skills directly to the role.',
    closingGuidance:
      'Wrap up in one or two crisp sentences respecting the reader’s time and inviting a quick conversation.',
    bestFor: 'Startups, founder outreach, fast-moving hiring pipelines, and direct applications',
  },
  {
    id: 'obsidian-gilt',
    name: 'Obsidian Gilt',
    description:
      'High-contrast obsidian full-bleed banner paired with luminous display serif typography for commanding presence.',
    tone: 'executive',
    layoutStyle: 'bold-header',
    accentColor: '#18181B',
    fontPairing: 'Playfair Display + Plus Jakarta Sans',
    openingGuidance:
      'Open with commanding boardroom poise, framing your signature strategic leadership achievement against the organization’s ambition.',
    bodyGuidance:
      'Highlight enterprise scale, revenue or margin ownership, and durable institutional transformations backed by verified milestones.',
    closingGuidance:
      'Conclude with composed executive confidence and an invitation to discuss long-term strategic value.',
    bestFor: 'C-suite, luxury retail, finance, architecture, and board-level leadership',
  },
  {
    id: 'sapphire-executive',
    name: 'Sapphire Executive',
    description:
      'Deep sapphire leadership ribbon with structured two-column contact grid and crisp strategic framing.',
    tone: 'executive',
    layoutStyle: 'executive',
    accentColor: '#1D3557',
    fontPairing: 'Libre Baskerville + Inter',
    openingGuidance:
      'Anchor your opening in enterprise scope, governance clarity, and measurable commercial or operational growth.',
    bodyGuidance:
      'Connect verified multi-team leadership achievements, stakeholder partnerships, and quantified performance gains directly to the role mandate.',
    closingGuidance:
      'Close decisively with a clear invitation to connect with the leadership or executive search committee.',
    bestFor: 'Enterprise consulting, corporate strategy, investment banking, and senior management',
  },
];
