import type { CoverLetterTemplate } from './types';

export const BUILT_IN_EDITORIAL_TEMPLATES: CoverLetterTemplate[] = [
  {
    id: 'botanical-atelier',
    name: 'Botanical Atelier',
    description:
      'Warm sage two-tone header band and refined editorial typography crafted for human, thoughtful storytelling.',
    tone: 'warm-collaborative',
    layoutStyle: 'ribbon-accent',
    accentColor: '#2D5A3D',
    fontPairing: 'Newsreader + DM Sans',
    openingGuidance:
      'Lead with genuine resonance for the organization’s craft, values, and human impact alongside your most relevant verified work.',
    bodyGuidance:
      'Weave collaborative product or creative delivery together with concrete verified results and thoughtful team stewardship.',
    closingGuidance:
      'Finish with warm professionalism and openness to an engaging conversation with the team.',
    bestFor: 'Sustainability, design studios, hospitality, culture-first brands, and creative leadership',
  },
  {
    id: 'monogram-prestige',
    name: 'Monogram Prestige',
    description:
      'Framed initials monogram emblem with archival double hairline rules for timeless institutional polish.',
    tone: 'executive',
    layoutStyle: 'monogram-frame',
    accentColor: '#1F2937',
    fontPairing: 'Playfair Display + Source Sans 3',
    openingGuidance:
      'Present a measured, distinguished introduction establishing senior credibility and direct fit with the firm’s standards.',
    bodyGuidance:
      'Articulate complex mandates, advisory rigor, and verified institutional outcomes in balanced, articulate prose.',
    closingGuidance:
      'Conclude with formal courtesy and readiness for a focused partner or leadership conversation.',
    bestFor: 'Law, advisory, private wealth, diplomacy, and senior executive searches',
  },
  {
    id: 'nordic-minimal',
    name: 'Nordic Minimal',
    description:
      'Airy Scandinavian whitespace, quiet typographic grid alignment, and restrained slate metadata.',
    tone: 'concise',
    layoutStyle: 'minimal',
    accentColor: '#475569',
    fontPairing: 'DM Sans + Inter',
    openingGuidance:
      'Begin with calm clarity—state the role, your core craft discipline, and one verified high-signal outcome.',
    bodyGuidance:
      'Present crisp, uncluttered evidence of systems thinking, user outcomes, and dependable cross-functional delivery.',
    closingGuidance:
      'Close simply and sincerely without filler, inviting a direct conversation.',
    bestFor: 'Product design, UX research, Scandinavian tech, and minimalist editorial roles',
  },
  {
    id: 'emerald-sidebar',
    name: 'Emerald Sidebar',
    description:
      'Full-bleed deep emerald contact and recipient rail paired with a wide, crisp reading column.',
    tone: 'editorial',
    layoutStyle: 'left-sidebar',
    accentColor: '#115E59',
    fontPairing: 'Newsreader + Plus Jakarta Sans',
    openingGuidance:
      'Pair a distinct architectural presentation with an engaging opening linking your verified domain expertise to the role’s core goals.',
    bodyGuidance:
      'Develop two cohesive paragraphs highlighting cross-functional execution, measurable impact, and adaptability.',
    closingGuidance:
      'Close with poised optimism and clear enthusiasm for exploring the opportunity together.',
    bestFor: 'Product management, growth leadership, healthcare operations, and modern consulting',
  },
  {
    id: 'amber-studio',
    name: 'Amber Studio',
    description:
      'Tactile warm amber top ribbon and two-tone masthead built for confident narrative craft.',
    tone: 'editorial',
    layoutStyle: 'ribbon-accent',
    accentColor: '#9A3412',
    fontPairing: 'Lora + DM Sans',
    openingGuidance:
      'Open with sharp editorial voice, tying a memorable verified launch or brand milestone directly to the company’s audience.',
    bodyGuidance:
      'Balance creative direction with measurable growth, adoption, or conversion outcomes from your verified background.',
    closingGuidance:
      'End with warm creative energy and an invitation to share selected work.',
    bestFor: 'Brand marketing, editorial direction, creative strategy, and communications',
  },
  {
    id: 'diplomatic-formal',
    name: 'Diplomatic Formal',
    description:
      'Burgundy monogram crest letterhead with balanced formal proportions and authoritative clarity.',
    tone: 'executive',
    layoutStyle: 'monogram-frame',
    accentColor: '#7F1D1D',
    fontPairing: 'Merriweather + Source Sans 3',
    openingGuidance:
      'Open with dignified formality, stating the appointment or fellowship sought and your foundational institutional credentials.',
    bodyGuidance:
      'Detail verified research, policy, legal, or governance contributions with precision and disciplined structure.',
    closingGuidance:
      'Close with classic formal deference and readiness to provide supporting materials or meet the committee.',
    bestFor: 'Public policy, academia, international organizations, legal counsel, and fellowships',
  },
  {
    id: 'violet-product',
    name: 'Plum Product Lead',
    description:
      'Deep aubergine architectural left stripe paired with crisp geometric sans metrics storytelling.',
    tone: 'technical',
    layoutStyle: 'modern-split',
    accentColor: '#4C1D95',
    fontPairing: 'Space Grotesk + Plus Jakarta Sans',
    openingGuidance:
      'Lead with product velocity and systems craftsmanship—connecting a verified shipped platform directly to the target product.',
    bodyGuidance:
      'Synthesize user insight, technical architecture trade-offs, and quantified retention or performance gains concisely.',
    closingGuidance:
      'Finish with crisp builder energy and an invitation to dive into product strategy together.',
    bestFor: 'Product leadership, AI tooling, developer platforms, and design engineering',
  },
  {
    id: 'charcoal-monolith',
    name: 'Charcoal Monolith',
    description:
      'Edge-to-edge charcoal left dossier rail with crisp inverse typography and high-signal body layout.',
    tone: 'technical',
    layoutStyle: 'left-sidebar',
    accentColor: '#1E293B',
    fontPairing: 'Montserrat + IBM Plex Sans',
    openingGuidance:
      'Open with architectural authority—stating your technical domain ownership and most relevant verified system impact.',
    bodyGuidance:
      'Lay out concrete reliability, latency, security, or scale milestones anchored in verified stack experience.',
    closingGuidance:
      'Close with direct engineering clarity and readiness for a technical architecture discussion.',
    bestFor: 'Principal engineering, systems architecture, cybersecurity, and technical leadership',
  },
];
