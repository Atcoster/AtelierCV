import type { PremiumVariant } from '@/types';
import { ArchObsidianVariant } from './arch-obsidian';
import { AureliaSplitVariant } from './aurelia-split';
import { BaxterRailVariant } from './baxter-rail';
import { BotanicalAtelierVariant } from './botanical-atelier';
import { BronzeCardsVariant } from './bronze-cards';
import { ChampagneBandVariant } from './champagne-band';
import { ComposableCloneVariant } from './composable-clone';
import { CoralCapsuleVariant } from './coral-capsule';
import { FacetRingsVariant } from './facet-rings';
import { HorizonRibbonVariant } from './horizon-ribbon';
import { IvoryEditorialVariant } from './ivory-editorial';
import { MaritimeArchVariant } from './maritime-arch';
import { NoirBentoVariant } from './noir-bento';
import { ObsidianGiltVariant } from './obsidian-gilt';
import { SapphireExecutiveVariant } from './sapphire-executive';
import type { PremiumVariantComponent } from './types';
import { UniversalCloneVariant } from '../universal-clone/universal-clone-variant';
import { VermilionAvantVariant } from './vermilion-avant';
import { VitalTealVariant } from './vital-teal';

export const PREMIUM_VARIANT_REGISTRY: Record<
  Exclude<PremiumVariant, 'none'>,
  PremiumVariantComponent
> = {
  'aurelia-split': AureliaSplitVariant,
  'baxter-rail': BaxterRailVariant,
  'horizon-ribbon': HorizonRibbonVariant,
  'arch-obsidian': ArchObsidianVariant,
  'bronze-cards': BronzeCardsVariant,
  'noir-bento': NoirBentoVariant,
  'facet-rings': FacetRingsVariant,
  'ivory-editorial': IvoryEditorialVariant,
  'champagne-band': ChampagneBandVariant,
  'vital-teal': VitalTealVariant,
  'coral-capsule': CoralCapsuleVariant,
  'obsidian-gilt': ObsidianGiltVariant,
  'vermilion-avant': VermilionAvantVariant,
  'botanical-atelier': BotanicalAtelierVariant,
  'sapphire-executive': SapphireExecutiveVariant,
  'maritime-arch': MaritimeArchVariant,
  'composable-clone': ComposableCloneVariant,
  'universal-clone': UniversalCloneVariant,
};
