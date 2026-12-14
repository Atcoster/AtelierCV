import { hexToRgba } from '../renderer-utils';
import {
  GridContacts,
  RecipientAndDateRow,
  SenderNameHeading,
} from './contact-and-recipient';
import { LetterBodyAndSignature } from './letter-body-and-signature';
import type { CoverLetterRenderContext } from './types';

/** Framed monogram emblem header cover-letter layout. */
export function MonogramFrameLayout({ ctx }: { ctx: CoverLetterRenderContext }) {
  const {
    mediumAccentBorder,
    colors,
    softAccentSurface,
    headingFamily,
    senderInitials,
    asPreview,
    senderName,
    nameSizePt,
    typography,
    senderMeta,
  } = ctx;

  return (
    <>
      <header
        style={{
          border: `1px solid ${mediumAccentBorder}`,
          outline: `1px solid ${hexToRgba(colors.primary, 0.12)}`,
          outlineOffset: '3px',
          borderRadius: '3px',
          padding: '16px 18px',
          marginBottom: '24px',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            width: '48px',
            height: '48px',
            flexShrink: 0,
            border: `2px double ${colors.primary}`,
            backgroundColor: softAccentSurface,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: headingFamily,
            fontSize: '15pt',
            fontWeight: 700,
            letterSpacing: '0.06em',
            color: colors.primary,
          }}
        >
          {senderInitials}
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <SenderNameHeading
            asPreview={asPreview}
            senderName={senderName}
            style={{
              fontFamily: headingFamily,
              fontSize: `${Math.round(nameSizePt * 0.94 * 10) / 10}pt`,
              fontWeight: typography.fontWeight.heading,
              letterSpacing: `${typography.headingLetterSpacingEm}em`,
              color: colors.headings,
              margin: 0,
              lineHeight: 1.18,
            }}
          />
          {senderMeta.length > 0 && (
            <div style={{ marginTop: '7px' }}>
              <GridContacts
                ctx={ctx}
                items={senderMeta}
                showIcons
                columns={Math.min(2, senderMeta.length)}
              />
            </div>
          )}
        </div>
      </header>

      <RecipientAndDateRow ctx={ctx} showInlineRe />
      <LetterBodyAndSignature ctx={ctx} hideReBlock showSignatureRule />
    </>
  );
}
