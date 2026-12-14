import type { TemplateMetadata } from '@/types';
import { buildTemplate, type TemplateCategory, type TemplateSpec } from './catalog/builder';
import { CLASSIC_EDITORIAL_SPECS } from './catalog/classic-editorial';
import { CLASSIC_ATS_SPECS } from './catalog/classic-ats';
import { CLASSIC_MINIMAL_SPECS } from './catalog/classic-minimal';
import { SIGNATURE_ARCH_SPECS } from './catalog/signature-arch';
import { SIGNATURE_SPLIT_SPECS } from './catalog/signature-split';
import { SIGNATURE_RIBBON_SPECS } from './catalog/signature-ribbon';
import { SIGNATURE_CARDS_SPECS } from './catalog/signature-cards';
import { SIGNATURE_EDITORIAL_SPECS } from './catalog/signature-editorial';
import { SIGNATURE_ATELIER_SPECS } from './catalog/signature-atelier';
import { REFINED_EXECUTIVE_SPECS } from './catalog/refined-executive';
import { REFINED_BANNERS_SPECS } from './catalog/refined-banners';
import { REFINED_MODERN_SPECS } from './catalog/refined-modern';
import { ARCHITECTURAL_OBSIDIAN_SPECS } from './catalog/architectural-obsidian';
import { ARCHITECTURAL_ATELIER_SPECS } from './catalog/architectural-atelier';
import { CURATED_HERITAGE_SPECS } from './catalog/curated-heritage';
import { CURATED_COUNSEL_SPECS } from './catalog/curated-counsel';
import { CURATED_CRAFT_SPECS } from './catalog/curated-craft';
import { CURATED_ANALYTIC_SPECS } from './catalog/curated-analytic';
import { CURATED_ATELIER_SPECS } from './catalog/curated-atelier';
import { CURATED_NOCTURNE_SPECS } from './catalog/curated-nocturne';
import { CURATED_EXECUTIVE_SPECS } from './catalog/curated-executive';
import { CURATED_BOTANICAL_SPECS } from './catalog/curated-botanical';
import { CURATED_NORDIC_SPECS } from './catalog/curated-nordic';

export type { TemplateCategory };

const TEMPLATE_SPECS: TemplateSpec[] = [
  ...CLASSIC_EDITORIAL_SPECS,
  ...CLASSIC_ATS_SPECS,
  ...CLASSIC_MINIMAL_SPECS,
  ...SIGNATURE_ARCH_SPECS,
  ...SIGNATURE_SPLIT_SPECS,
  ...SIGNATURE_RIBBON_SPECS,
  ...SIGNATURE_CARDS_SPECS,
  ...SIGNATURE_EDITORIAL_SPECS,
  ...SIGNATURE_ATELIER_SPECS,
  ...REFINED_EXECUTIVE_SPECS,
  ...REFINED_BANNERS_SPECS,
  ...REFINED_MODERN_SPECS,
  ...ARCHITECTURAL_OBSIDIAN_SPECS,
  ...ARCHITECTURAL_ATELIER_SPECS,
  ...CURATED_HERITAGE_SPECS,
  ...CURATED_COUNSEL_SPECS,
  ...CURATED_CRAFT_SPECS,
  ...CURATED_ANALYTIC_SPECS,
  ...CURATED_ATELIER_SPECS,
  ...CURATED_NOCTURNE_SPECS,
  ...CURATED_EXECUTIVE_SPECS,
  ...CURATED_BOTANICAL_SPECS,
  ...CURATED_NORDIC_SPECS,
];

export const TEMPLATES: TemplateMetadata[] = TEMPLATE_SPECS.map(buildTemplate);
