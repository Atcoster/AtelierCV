import type { CareerProfile, CVColorConfig, CVDesignConfig } from '@/types';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { resolveHeaderRenderContext } from './core/cv-header-context';
import { HeaderContactsBlock } from './core/cv-header-contacts';
import { HeaderPhoto } from './core/cv-header-media';
import {
  HeaderBottomContactBars,
  HeaderMonogramBadge,
  HeaderSplitRightContacts,
  resolveHeaderFlexDirection,
} from './core/cv-header-parts';
import { HeaderNameAndHeadline } from './core/cv-header-title';

export interface CVHeaderProps {
  profile: CareerProfile;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  isPrint: boolean;
  asPreview?: boolean;
  isSidebarHeader?: boolean;
  colorOverride?: CVColorConfig;
  fullBleedPadding?: { top: number; right: number; left: number };
  onSelectSection?: (sectionKey: string) => void;
  selectedSection?: string | null;
}

export function CVHeader({
  profile,
  design,
  variant,
  isPrint,
  asPreview = false,
  isSidebarHeader = false,
  colorOverride,
  fullBleedPadding,
  onSelectSection,
  selectedSection,
}: CVHeaderProps) {
  const ctx = resolveHeaderRenderContext({
    profile,
    design,
    variant,
    isPrint,
    isSidebarHeader,
    colorOverride,
    fullBleedPadding,
    onSelectSection,
    selectedSection,
  });

  const photoNode = ctx.showPhoto ? (
    <HeaderPhoto
      profile={profile}
      design={design}
      colors={ctx.colors}
      headingFamily={ctx.headingFamily}
      fullName={ctx.fullName}
      portraitAltTemplate={ctx.docLabels.micro.portraitAlt}
      useInverseText={ctx.meta.useInverseText}
      isPrint={isPrint}
    />
  ) : null;

  const contactsProps = {
    contacts: ctx.contacts,
    isSidebarHeader,
    atsFriendlyMode: Boolean(design.atsFriendlyMode),
    isCentered: ctx.meta.isCentered,
    isInteractive: ctx.isInteractive,
    showIcons: ctx.showIcons,
    variant,
    colors: ctx.colors,
    iconTint: ctx.iconTint,
    useInverseText: ctx.meta.useInverseText,
    contactFontSize: ctx.contactFontSize,
    contactColor: ctx.meta.contactColor,
    hairlineSepColor: ctx.meta.hairlineSepColor,
  };

  return (
    <header
      {...ctx.interactiveProps}
      style={ctx.meta.wrapperStyle}
      className={ctx.isInteractive ? 'group rounded-sm transition-colors duration-150' : undefined}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: resolveHeaderFlexDirection(
            isSidebarHeader,
            ctx.meta.isCentered,
            Boolean(photoNode),
            ctx.photoSettings.alignment,
            ctx.meta.isSplit,
            ctx.useSplitRightColumn,
          ),
          alignItems: ctx.meta.isCentered
            ? 'center'
            : isSidebarHeader
              ? ctx.photoSettings.alignment === 'center' ? 'center' : 'flex-start'
              : 'center',
          justifyContent: ctx.meta.isSplit ? 'space-between' : ctx.meta.isCentered ? 'center' : 'flex-start',
          gap: isSidebarHeader ? '12px' : '16px',
          textAlign: ctx.meta.isCentered ? 'center' : 'left',
          paddingBottom: ctx.meta.isSplitContactBar ? '10px' : undefined,
        }}
      >
        {photoNode}
        {ctx.meta.isMonogram && (
          <HeaderMonogramBadge
            fullName={ctx.fullName}
            headingFamily={ctx.headingFamily}
            colors={ctx.colors}
            useInverseText={ctx.meta.useInverseText}
          />
        )}
        <div style={{ flex: 1, minWidth: 0, width: ctx.meta.isCentered || isSidebarHeader ? '100%' : undefined }}>
          <HeaderNameAndHeadline
            fullName={ctx.fullName}
            headline={ctx.headline}
            showHeadline={ctx.visibility.showHeadline}
            asPreview={asPreview}
            isCentered={ctx.meta.isCentered}
            isFullBand={ctx.meta.isFullBand}
            typography={ctx.typography}
            headingFamily={ctx.headingFamily}
            monoFamily={ctx.monoFamily}
            headerTextColor={ctx.meta.headerTextColor}
            headlineColor={ctx.meta.headlineColor}
            sourceBadge={ctx.sourceBadge}
            colors={ctx.colors}
          />
          {!ctx.meta.isSplit && !ctx.meta.isSplitContactBar && ctx.contacts.length > 0 && (
            <HeaderContactsBlock {...contactsProps} extraStyle={{ marginTop: isSidebarHeader ? '10px' : '9px' }} />
          )}
        </div>
        {ctx.useSplitRightColumn && ctx.contacts.length > 0 && (
          <HeaderSplitRightContacts
            contacts={ctx.contacts}
            contactFontSize={ctx.contactFontSize}
            contactColor={ctx.meta.contactColor}
            isInteractive={ctx.isInteractive}
            showIcons={ctx.showIcons}
            variant={variant}
            colors={ctx.colors}
            iconTint={ctx.iconTint}
            useInverseText={ctx.meta.useInverseText}
          />
        )}
      </div>
      <HeaderBottomContactBars
        useSplitFullGrid={ctx.useSplitFullGrid}
        isSplitContactBar={ctx.meta.isSplitContactBar}
        hasContacts={ctx.contacts.length > 0}
        useInverseText={ctx.meta.useInverseText}
        colors={ctx.colors}
        contactsProps={contactsProps}
      />
    </header>
  );
}
