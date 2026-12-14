import { getTemplateById } from '@/lib/templates';
import type { MultilingualIntent } from '../template-variations';
import {
  ACADEMIC_SECTION_ORDER,
  DARK_CANVAS_ARCHETYPE,
  DEFAULT_ARCHETYPE,
  HEALTHCARE_ARCHETYPE,
  MINIMAL_ARCHETYPE,
  TECH_ARCHETYPE,
  TECH_SECTION_ORDER,
  type ArchetypeDraftConfig,
} from './archetype-presets';
import { sanitizeBaseTemplateId } from './sanitize';
import { TEMPLATE_ID_SET } from './types';

export type { ArchetypeDraftConfig } from './archetype-presets';

/** Selects base template, category, fonts, and structural styling from multilingual prompt intent. */
export function selectArchetypeConfig(
  lower: string,
  intent: MultilingualIntent,
  preferredBaseTemplateId?: string,
): ArchetypeDraftConfig {
  if (preferredBaseTemplateId && TEMPLATE_ID_SET.has(preferredBaseTemplateId)) {
    const baseTemplateId = sanitizeBaseTemplateId(preferredBaseTemplateId, undefined);
    const tpl = getTemplateById(baseTemplateId);
    return {
      baseTemplateId,
      category: tpl.category,
      name: `${tpl.name} Custom`,
      description: tpl.description,
      headingFont: tpl.defaultDesign.typography.headingFont,
      bodyFont: tpl.defaultDesign.typography.bodyFont,
      atsFriendlyMode: false,
    };
  }

  const {
    wantsCompact, wantsDarkSidebar, wantsDarkCanvas, wantsMinimal,
    wantsExecutive, wantsAcademic, wantsTech, wantsCreative, wantsEditorial, wantsHealthcare,
  } = intent;

  if (wantsDarkCanvas) return DARK_CANVAS_ARCHETYPE;

  if (wantsAcademic) {
    return {
      baseTemplateId: /\b(harvard|ivy|centered)\b/i.test(lower) ? 'classic-harvard-ats' : 'academic-ledger',
      category: 'academic',
      name: 'Academic Research Dossier',
      description: 'Publication-forward single-column curriculum vitae with serif authority and clean chronological scan lines.',
      headingFont: 'Libre Baskerville',
      bodyFont: 'Source Sans 3',
      headerStyle: 'masthead-rule',
      dividerStyle: 'hairline',
      skillStyle: 'inline-comma',
      bulletStyle: 'disc',
      atsFriendlyMode: true,
      sectionOrder: ACADEMIC_SECTION_ORDER,
    };
  }

  if (wantsDarkSidebar) {
    return {
      baseTemplateId: wantsExecutive ? 'premium-nordic-slate' : wantsCreative ? 'premium-baxter-rail' : 'premium-aurelia-split',
      category: wantsExecutive ? 'executive' : wantsCreative ? 'creative' : 'premium',
      name: wantsExecutive ? 'Executive Dark Rail' : 'Contrast Studio Rail',
      description: 'Full-bleed dark sidebar framing contact details and core competencies beside an unhurried experience column.',
      headingFont: wantsExecutive ? 'Libre Baskerville' : 'Plus Jakarta Sans',
      bodyFont: wantsExecutive ? 'Inter' : 'DM Sans',
      sidebarStyle: 'full-bleed-dark',
      dividerStyle: 'accent-bar',
      skillStyle: 'competence-bars',
      atsFriendlyMode: false,
    };
  }

  if (wantsMinimal && wantsTech) {
    return {
      baseTemplateId: wantsCompact ? 'minimal-precision' : 'minimal-swiss',
      category: 'minimal',
      name: wantsCompact ? 'Compact Swiss Engineer' : 'Swiss Minimal Tech Lead',
      description: 'Modernist Swiss single-column layout with flush-left alignment, crisp hairline rules, and high-signal technical hierarchy.',
      headingFont: 'Space Grotesk',
      bodyFont: 'IBM Plex Sans',
      headerStyle: 'split-contact-bar',
      dividerStyle: 'hairline',
      skillStyle: 'compact-grid',
      bulletStyle: 'dash',
      atsFriendlyMode: true,
      sectionOrder: TECH_SECTION_ORDER,
    };
  }

  if (wantsCompact) {
    return {
      baseTemplateId: 'minimal-precision',
      category: wantsTech ? 'technical' : 'minimal',
      name: wantsTech ? 'Compact 1-Page Engineer' : 'Precision Single-Page',
      description: 'High-density single-page grid calibrated to fit multi-year achievements cleanly without crowding.',
      headingFont: wantsTech ? 'Space Grotesk' : 'DM Sans',
      bodyFont: 'Inter',
      headerStyle: 'masthead-rule',
      dividerStyle: 'hairline',
      skillStyle: 'compact-grid',
      bulletStyle: 'square',
      atsFriendlyMode: true,
    };
  }

  if (wantsExecutive) {
    const baseTemplateId = /\b(two-column|split|sidebar)\b/i.test(lower) ? 'executive-slate' : 'executive-boardroom';
    return {
      baseTemplateId,
      category: 'executive',
      name: 'Executive Boardroom Dossier',
      description: 'Authoritative executive masthead pairing classical serif headings with structured leadership hierarchy.',
      headingFont: 'Merriweather',
      bodyFont: 'IBM Plex Sans',
      headerStyle: baseTemplateId === 'executive-boardroom' ? 'full-width-band' : 'split-contact-bar',
      dividerStyle: 'double-rule',
      skillStyle: 'compact-grid',
      bulletStyle: 'square',
      atsFriendlyMode: baseTemplateId === 'executive-boardroom',
    };
  }

  if (wantsCreative) {
    return {
      baseTemplateId: /\b(ribbon|right)\b/i.test(lower) ? 'premium-horizon-ribbon' : 'premium-baxter-rail',
      category: 'creative',
      name: 'Creative Studio Signature',
      description: 'Expressive two-column composition with bold accent framing, structured skill meters, and studio typography.',
      headingFont: 'Montserrat',
      bodyFont: 'Plus Jakarta Sans',
      dividerStyle: 'accent-bar',
      skillStyle: 'subtle-pills',
      bulletStyle: 'disc',
      atsFriendlyMode: false,
    };
  }

  if (wantsHealthcare) return HEALTHCARE_ARCHETYPE;

  if (wantsEditorial) {
    return {
      baseTemplateId: /\b(two-column|sidebar)\b/i.test(lower) ? 'premium-ivory-editorial' : 'editorial-classic',
      category: 'editorial',
      name: 'Warm Editorial Product',
      description: 'Refined serif-and-sans editorial layout with generous margins, double-rule dividers, and calm visual cadence.',
      headingFont: 'Newsreader',
      bodyFont: 'Plus Jakarta Sans',
      headerStyle: 'masthead-rule',
      dividerStyle: 'double-rule',
      skillStyle: 'subtle-pills',
      bulletStyle: 'disc',
      atsFriendlyMode: false,
    };
  }

  if (wantsTech) return TECH_ARCHETYPE;
  if (wantsMinimal) return MINIMAL_ARCHETYPE;
  return DEFAULT_ARCHETYPE;
}
