import type * as React from 'react';
import type { CVColorConfig } from '@/types';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { CVContactIcon, inferContactIconType } from '../cv-icons';
import type { ContactEntry } from './contact-and-proficiency';

export function HeaderContactItem({
  item,
  isInteractive,
  showIcons,
  variant,
  colors,
  iconTint,
  useInverseText,
  extraStyle,
}: {
  item: ContactEntry;
  isInteractive: boolean;
  showIcons: boolean;
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
  iconTint: string;
  useInverseText: boolean;
  extraStyle?: React.CSSProperties;
}) {
  const wrapStyle: React.CSSProperties = {
    overflowWrap: 'anywhere',
    wordBreak: 'break-word',
    minWidth: 0,
  };

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        minWidth: 0,
        maxWidth: '100%',
        lineHeight: 1.3,
        ...extraStyle,
      }}
    >
      {showIcons && (
        <CVContactIcon
          type={inferContactIconType(item.key, item.label)}
          iconStyle={variant.iconStyle}
          accentColor={colors.accent}
          tintColor={iconTint}
          inverse={useInverseText}
        />
      )}
      {item.href && !isInteractive ? (
        <a href={item.href} style={{ color: 'inherit', textDecoration: 'none', ...wrapStyle }}>
          {item.label}
        </a>
      ) : (
        <span style={wrapStyle}>{item.label}</span>
      )}
    </span>
  );
}
