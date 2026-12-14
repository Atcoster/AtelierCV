import type * as React from 'react';
import { CVContactIcon, inferContactIconType } from '../cv-icons';
import type { CoverLetterRenderContext, SenderMetaItem } from './types';

/** Renders the applicant name as an accessible h1 or preview div. */
export function SenderNameHeading({
  asPreview,
  senderName,
  style,
}: {
  asPreview: boolean;
  senderName: string;
  style: React.CSSProperties;
}) {
  return asPreview ? <div style={style}>{senderName}</div> : <h1 style={style}>{senderName}</h1>;
}

/** Multi-column contact metadata grid used across cover-letter header styles. */
export function GridContacts({
  ctx,
  items,
  showIcons,
  inverse = false,
  columns = items.length >= 3 ? 3 : Math.max(1, items.length),
  alignRight = false,
}: {
  ctx: CoverLetterRenderContext;
  items: SenderMetaItem[];
  showIcons: boolean;
  inverse?: boolean;
  columns?: number;
  alignRight?: boolean;
}) {
  if (items.length === 0) return null;
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${columns}, minmax(0, auto))`,
        columnGap: '18px',
        rowGap: '5px',
        justifyContent: alignRight ? 'end' : 'start',
        alignItems: 'center',
        fontSize: `${ctx.metaSizePt}pt`,
        color: inverse ? ctx.inverseMutedInk : ctx.colors.secondary,
        lineHeight: 1.35,
      }}
    >
      {items.map((item) => (
        <span
          key={item.key}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            minWidth: 0,
            overflowWrap: 'anywhere',
          }}
        >
          {showIcons && (
            <CVContactIcon
              type={inferContactIconType(item.key, item.label)}
              iconStyle="minimal"
              accentColor={inverse ? ctx.inverseHeadingInk : ctx.colors.accent}
              tintColor={inverse ? 'rgba(255,255,255,0.14)' : ctx.iconTint}
              inverse={inverse && ctx.isDarkPrimary}
            />
          )}
          <span>{item.label}</span>
        </span>
      ))}
    </div>
  );
}

/** Recipient address block paired with right-aligned localized date and optional inline RE line. */
export function RecipientAndDateRow({
  ctx,
  showInlineRe = false,
}: {
  ctx: CoverLetterRenderContext;
  showInlineRe?: boolean;
}) {
  const {
    coverLetter,
    resolvedRecipientTitle,
    colors,
    baseFontPt,
    letterDefaults,
    formattedDate,
    monoFamily,
    dateSizePt,
  } = ctx;

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: '16px',
        marginBottom: showInlineRe ? '20px' : '16px',
      }}
    >
      <div style={{ minWidth: 0 }}>
        {(coverLetter.recipientName || resolvedRecipientTitle) && (
          <div style={{ fontWeight: 600, color: colors.headings }}>
            {coverLetter.recipientName || resolvedRecipientTitle}
          </div>
        )}
        {coverLetter.recipientName && resolvedRecipientTitle && (
          <div style={{ color: colors.secondary }}>{resolvedRecipientTitle}</div>
        )}
        {coverLetter.companyName && (
          <div style={{ color: colors.secondary }}>{coverLetter.companyName}</div>
        )}
        {showInlineRe && coverLetter.roleTitle && (
          <div
            style={{
              marginTop: '8px',
              fontSize: `${Math.max(8.7, baseFontPt * 0.91)}pt`,
              fontWeight: 600,
              color: colors.accent,
            }}
          >
            {letterDefaults.rePrefix} {coverLetter.roleTitle}
          </div>
        )}
      </div>
      {formattedDate && (
        <div
          title={letterDefaults.dateLabel}
          aria-label={`${letterDefaults.dateLabel}: ${formattedDate}`}
          style={{
            fontFamily: monoFamily,
            fontSize: `${dateSizePt}pt`,
            color: colors.muted,
            fontVariantNumeric: 'tabular-nums lining-nums',
            flexShrink: 0,
            textAlign: 'right',
          }}
        >
          {formattedDate}
        </div>
      )}
    </div>
  );
}
