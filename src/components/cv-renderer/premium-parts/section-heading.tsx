import { resolveCvFontFamily } from '@/lib/fonts';
import { AvantEditorialHeading, GiltRuleHeading, TealRuleHeading } from './heading-accent-rules';
import {
  BronzeTabHeading,
  FacetRibbonHeading,
  HorizonBarHeading,
  HorizonBoxedHeading,
  NoirBarHeading,
} from './heading-banner-styles';
import { BotanicalRuleHeading, CleanLineHeading, SapphireTickHeading } from './heading-editorial-rules';
import { AureliaCircleHeading, BaxterPillHeading, CloneDashedHeading } from './heading-icon-styles';
import type { PremiumHeadingVariantProps, PremiumSectionHeadingProps } from './types';

/** Dispatches a section heading to the selected premium template heading variant. */
export function PremiumSectionHeading({
  sectionKey,
  title,
  styleType,
  design,
  variant,
  colors,
  visibility,
  inverse = false,
}: PremiumSectionHeadingProps) {
  const variantProps: PremiumHeadingVariantProps = {
    sectionKey,
    title,
    design,
    colors,
    visibility,
    headingFamily: resolveCvFontFamily(design.typography.headingFont),
    headingPt: Math.max(8.5, design.typography.fontSizePt * 0.96),
    showIcon: variant.showSectionIcons && variant.iconStyle !== 'none' && !design.atsFriendlyMode,
    inverse,
  };

  switch (styleType) {
    case 'clone-dashed':
      return <CloneDashedHeading {...variantProps} />;
    case 'aurelia-circle':
      return <AureliaCircleHeading {...variantProps} />;
    case 'baxter-pill':
      return <BaxterPillHeading {...variantProps} />;
    case 'horizon-bar':
      return <HorizonBarHeading {...variantProps} />;
    case 'horizon-boxed':
      return <HorizonBoxedHeading {...variantProps} />;
    case 'bronze-tab':
      return <BronzeTabHeading {...variantProps} />;
    case 'noir-bar':
      return <NoirBarHeading {...variantProps} />;
    case 'facet-ribbon':
      return <FacetRibbonHeading {...variantProps} />;
    case 'teal-rule':
      return <TealRuleHeading {...variantProps} />;
    case 'gilt-rule':
      return <GiltRuleHeading {...variantProps} />;
    case 'avant-editorial':
      return <AvantEditorialHeading {...variantProps} />;
    case 'botanical-rule':
      return <BotanicalRuleHeading {...variantProps} />;
    case 'sapphire-tick':
      return <SapphireTickHeading {...variantProps} />;
    case 'ivory-rule':
    case 'clean-line':
    default:
      return <CleanLineHeading {...variantProps} />;
  }
}
