import type * as React from 'react';
import type { CVColorConfig, CVCustomSection } from '@/types';
import {
  PremiumCustomSectionBody,
  PremiumSectionBody,
  PremiumSectionHeading,
  renderTitleForSection,
  type PremiumSectionRenderOptions,
} from '../premium-parts';
import { PremiumWrappedSection } from './contact-block';
import type { PremiumHeadingStyleType, PremiumVariantContext } from './types';

export function PremiumSectionBlock({
  ctx,
  sectionKey,
  headingStyleType,
  secColors,
  isSidebar,
  inverse = false,
  renderOptions = {},
  labelSuffix = '',
  headingWrapperStyle,
  wrapInner,
}: {
  ctx: PremiumVariantContext;
  sectionKey: string;
  headingStyleType: PremiumHeadingStyleType;
  secColors: CVColorConfig;
  isSidebar: boolean;
  inverse?: boolean;
  renderOptions?: PremiumSectionRenderOptions;
  labelSuffix?: string;
  headingWrapperStyle?: React.CSSProperties;
  wrapInner?: (inner: React.ReactNode) => React.ReactNode;
}) {
  const title = renderTitleForSection(sectionKey, ctx.docLocale);
  const heading = (
    <PremiumSectionHeading
      sectionKey={sectionKey}
      title={title}
      styleType={headingStyleType}
      design={ctx.design}
      variant={ctx.variant}
      colors={secColors}
      visibility={ctx.visibility}
      inverse={inverse}
    />
  );
  const inner = (
    <>
      {headingWrapperStyle ? <div style={headingWrapperStyle}>{heading}</div> : heading}
      <PremiumSectionBody
        sectionKey={sectionKey}
        profile={ctx.profile}
        design={ctx.design}
        variant={ctx.variant}
        colors={secColors}
        isSidebar={isSidebar}
        isPrint={ctx.isPrint}
        isInteractive={ctx.isInteractive}
        options={renderOptions}
      />
    </>
  );

  return (
    <PremiumWrappedSection ctx={ctx} sectionKey={sectionKey} label={`${title}${labelSuffix}`}>
      {wrapInner ? wrapInner(inner) : inner}
    </PremiumWrappedSection>
  );
}

export function PremiumCustomBlock({
  ctx,
  section,
  headingStyleType,
  secColors,
  inverse = false,
  cloneArrowBullets = false,
  labelSuffix = '',
  headingWrapperStyle,
  wrapInner,
}: {
  ctx: PremiumVariantContext;
  section: CVCustomSection;
  headingStyleType: PremiumHeadingStyleType;
  secColors: CVColorConfig;
  inverse?: boolean;
  cloneArrowBullets?: boolean;
  labelSuffix?: string;
  headingWrapperStyle?: React.CSSProperties;
  wrapInner?: (inner: React.ReactNode) => React.ReactNode;
}) {
  const heading = (
    <PremiumSectionHeading
      sectionKey="additionalSections"
      title={section.title}
      styleType={headingStyleType}
      design={ctx.design}
      variant={ctx.variant}
      colors={secColors}
      visibility={ctx.visibility}
      inverse={inverse}
    />
  );
  const inner = (
    <>
      {headingWrapperStyle ? <div style={headingWrapperStyle}>{heading}</div> : heading}
      <PremiumCustomSectionBody
        section={section}
        design={ctx.design}
        variant={ctx.variant}
        colors={secColors}
        cloneArrowBullets={cloneArrowBullets}
      />
    </>
  );

  return (
    <PremiumWrappedSection
      ctx={ctx}
      sectionKey={`custom:${section.id}`}
      label={`${section.title}${labelSuffix}`}
    >
      {wrapInner ? wrapInner(inner) : inner}
    </PremiumWrappedSection>
  );
}

export function PremiumColumnList({
  ctx,
  keys,
  customSections,
  headingStyleType,
  secColors,
  isSidebar,
  inverse = false,
  getOptions,
  cloneArrowBullets = false,
  labelSuffix = '',
  headingWrapperStyle,
  wrapInner,
}: {
  ctx: PremiumVariantContext;
  keys: string[];
  customSections: CVCustomSection[];
  headingStyleType: PremiumHeadingStyleType;
  secColors: CVColorConfig;
  isSidebar: boolean;
  inverse?: boolean;
  getOptions?: (key: string) => PremiumSectionRenderOptions;
  cloneArrowBullets?: boolean;
  labelSuffix?: string;
  headingWrapperStyle?: React.CSSProperties;
  wrapInner?: (inner: React.ReactNode) => React.ReactNode;
}) {
  return (
    <>
      {keys.map((key) => (
        <PremiumSectionBlock
          key={key}
          ctx={ctx}
          sectionKey={key}
          headingStyleType={headingStyleType}
          secColors={secColors}
          isSidebar={isSidebar}
          inverse={inverse}
          renderOptions={getOptions ? getOptions(key) : undefined}
          labelSuffix={labelSuffix}
          headingWrapperStyle={headingWrapperStyle}
          wrapInner={wrapInner}
        />
      ))}
      {customSections.map((sec) => (
        <PremiumCustomBlock
          key={`custom:${sec.id}`}
          ctx={ctx}
          section={sec}
          headingStyleType={headingStyleType}
          secColors={secColors}
          inverse={inverse}
          cloneArrowBullets={cloneArrowBullets}
          labelSuffix={labelSuffix}
          headingWrapperStyle={headingWrapperStyle}
          wrapInner={wrapInner}
        />
      ))}
    </>
  );
}
