import type * as React from 'react';
import type { CVColorConfig, CVDesignConfig } from '@/types';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import type { ContactEntry } from './contact-and-proficiency';
import { HeaderContactItem } from './cv-header-contact-item';
import { HeaderContactsBlock } from './cv-header-contacts';
import { getInitials } from './format-and-photo';

export function buildHeaderInteractiveProps(
  isPrint: boolean,
  editHeaderAria: string,
  onSelectSection?: (sectionKey: string) => void,
) {
  if (isPrint || !onSelectSection) return {};
  return {
    role: 'button' as const,
    tabIndex: 0,
    onClick: () => onSelectSection('personalDetails'),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelectSection('personalDetails');
      }
    },
    'aria-label': editHeaderAria,
  };
}

export function HeaderMonogramBadge({
  fullName,
  headingFamily,
  colors,
  useInverseText,
}: {
  fullName: string;
  headingFamily: string;
  colors: CVColorConfig;
  useInverseText: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      style={{
        width: '40px',
        height: '40px',
        borderRadius: '6px',
        border: `1.5px solid ${useInverseText ? 'rgba(255,255,255,0.5)' : colors.primary}`,
        backgroundColor: useInverseText ? 'rgba(255,255,255,0.12)' : colors.surface,
        color: useInverseText ? '#FFFFFF' : colors.primary,
        fontFamily: headingFamily,
        fontWeight: 700,
        fontSize: '13pt',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {getInitials(fullName)}
    </div>
  );
}

export function HeaderSplitRightContacts({
  contacts,
  contactFontSize,
  contactColor,
  isInteractive,
  showIcons,
  variant,
  colors,
  iconTint,
  useInverseText,
}: {
  contacts: ContactEntry[];
  contactFontSize: string;
  contactColor: string;
  isInteractive: boolean;
  showIcons: boolean;
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
  iconTint: string;
  useInverseText: boolean;
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: '4px',
        fontSize: contactFontSize,
        color: contactColor,
        textAlign: 'right',
        flexShrink: 0,
        maxWidth: '42%',
        minWidth: 0,
      }}
    >
      {contacts.map((item) => (
        <HeaderContactItem
          key={item.key}
          item={item}
          isInteractive={isInteractive}
          showIcons={showIcons}
          variant={variant}
          colors={colors}
          iconTint={iconTint}
          useInverseText={useInverseText}
          extraStyle={{ justifyContent: 'flex-end' }}
        />
      ))}
    </div>
  );
}

export function HeaderBottomContactBars({
  useSplitFullGrid,
  isSplitContactBar,
  hasContacts,
  useInverseText,
  colors,
  contactsProps,
}: {
  useSplitFullGrid: boolean;
  isSplitContactBar: boolean;
  hasContacts: boolean;
  useInverseText: boolean;
  colors: CVColorConfig;
  contactsProps: React.ComponentProps<typeof HeaderContactsBlock>;
}) {
  if (!hasContacts) return null;
  return (
    <>
      {useSplitFullGrid && (
        <div
          style={{
            marginTop: '10px',
            paddingTop: '8px',
            borderTop: `1px solid ${useInverseText ? 'rgba(255,255,255,0.22)' : colors.dividers}`,
          }}
        >
          <HeaderContactsBlock {...contactsProps} />
        </div>
      )}
      {isSplitContactBar && (
        <div
          style={{
            padding: '8px 12px',
            backgroundColor: colors.surface,
            borderTop: `1.5px solid ${colors.primary}`,
            borderBottom: `1px solid ${colors.borders}`,
            borderRadius: '3px',
          }}
        >
          <HeaderContactsBlock {...contactsProps} />
        </div>
      )}
    </>
  );
}

export function resolveHeaderFlexDirection(
  isSidebarHeader: boolean,
  isCentered: boolean,
  hasPhoto: boolean,
  photoAlignment: CVDesignConfig['photoSettings']['alignment'],
  isSplit: boolean,
  useSplitRightColumn: boolean,
): 'column' | 'row' | 'row-reverse' {
  if (isSidebarHeader || isCentered) return 'column';
  const photoOrderRight = photoAlignment === 'right' || (isSplit && photoAlignment !== 'left');
  return hasPhoto && photoOrderRight && !useSplitRightColumn ? 'row-reverse' : 'row';
}
