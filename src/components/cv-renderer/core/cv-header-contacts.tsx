import * as React from 'react';
import type { CVColorConfig } from '@/types';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import type { ContactEntry } from './contact-and-proficiency';
import {
  buildAtsContactRows,
  buildCenteredContactRows,
  resolveContactGridColumns,
} from './contact-partition';
import { HeaderContactItem } from './cv-header-contact-item';

function HairlineSeparator({ color }: { color: string }) {
  return (
    <span
      aria-hidden="true"
      style={{
        display: 'inline-block',
        width: '1px',
        height: '0.85em',
        backgroundColor: color,
        flexShrink: 0,
      }}
    />
  );
}

export interface HeaderContactsBlockProps {
  contacts: ContactEntry[];
  isSidebarHeader: boolean;
  atsFriendlyMode: boolean;
  isCentered: boolean;
  isInteractive: boolean;
  showIcons: boolean;
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
  iconTint: string;
  useInverseText: boolean;
  contactFontSize: string;
  contactColor: string;
  hairlineSepColor: string;
  extraStyle?: React.CSSProperties;
}

export function HeaderContactsBlock({
  contacts,
  isSidebarHeader,
  atsFriendlyMode,
  isCentered,
  isInteractive,
  showIcons,
  variant,
  colors,
  iconTint,
  useInverseText,
  contactFontSize,
  contactColor,
  hairlineSepColor,
  extraStyle,
}: HeaderContactsBlockProps) {
  if (contacts.length === 0) return null;

  const itemSharedProps = { isInteractive, showIcons, variant, colors, iconTint, useInverseText };

  if (isSidebarHeader) {
    return (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr)',
          rowGap: '5px',
          fontSize: contactFontSize,
          color: contactColor,
          minWidth: 0,
          ...extraStyle,
        }}
      >
        {contacts.map((item) => (
          <HeaderContactItem key={item.key} item={item} {...itemSharedProps} extraStyle={{ display: 'flex' }} />
        ))}
      </div>
    );
  }

  if (atsFriendlyMode || isCentered) {
    const rows = atsFriendlyMode ? buildAtsContactRows(contacts) : buildCenteredContactRows(contacts);
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: isCentered ? 'center' : 'flex-start',
          gap: atsFriendlyMode ? '4px' : '5px',
          fontSize: contactFontSize,
          color: contactColor,
          minWidth: 0,
          userSelect: atsFriendlyMode ? 'text' : undefined,
          ...extraStyle,
        }}
      >
        {rows.map((row, rowIdx) => (
          <div
            key={rowIdx}
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: isCentered ? 'center' : 'flex-start',
              alignItems: 'center',
              gap: atsFriendlyMode ? (row.length <= 3 ? '4px 12px' : '4px 16px') : showIcons ? '6px 16px' : '6px 12px',
              minWidth: 0,
              maxWidth: '100%',
            }}
          >
            {row.map((item, idx) => (
              <React.Fragment key={item.key}>
                {idx > 0 && (atsFriendlyMode ? row.length <= 3 : !showIcons) && (
                  <HairlineSeparator color={hairlineSepColor} />
                )}
                <HeaderContactItem item={item} {...itemSharedProps} />
              </React.Fragment>
            ))}
          </div>
        ))}
      </div>
    );
  }

  const cols = resolveContactGridColumns(contacts.length);
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: cols === 1 ? 'minmax(0, 1fr)' : `repeat(${cols}, minmax(0, 1fr))`,
        columnGap: '16px',
        rowGap: '5px',
        alignItems: 'center',
        fontSize: contactFontSize,
        color: contactColor,
        minWidth: 0,
        ...extraStyle,
      }}
    >
      {contacts.map((item) => (
        <HeaderContactItem key={item.key} item={item} {...itemSharedProps} extraStyle={{ display: 'flex' }} />
      ))}
    </div>
  );
}
