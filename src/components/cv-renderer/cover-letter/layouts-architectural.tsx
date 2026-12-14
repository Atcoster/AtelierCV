import { hexToRgba } from '../renderer-utils';
import {
  GridContacts,
  RecipientAndDateRow,
  SenderNameHeading,
} from './contact-and-recipient';
import { LeftSidebarRail } from './layout-left-sidebar-rail';
import { LetterBodyAndSignature } from './letter-body-and-signature';
import type { CoverLetterRenderContext } from './types';

/** Two-column architectural layout pairing an edge-to-edge left rail with the letter body. */
export function LeftSidebarLayout({ ctx }: { ctx: CoverLetterRenderContext }) {
  const {
    coverLetter,
    marginTopPx,
    marginRightPx,
    marginBottomPx,
    marginLeftPx,
    colors,
    letterDefaults,
    headingFamily,
    baseFontPt,
  } = ctx;

  return (
    <>
      <LeftSidebarRail ctx={ctx} />

      {/* Right Wide Crisp Editorial Column (70.5%) */}
      <div
        style={{
          flex: 1,
          minWidth: 0,
          padding: `${Math.max(38, marginTopPx)}px ${Math.max(36, marginRightPx * 0.8)}px ${marginBottomPx}px ${Math.max(34, marginLeftPx * 0.72)}px`,
          boxSizing: 'border-box',
        }}
      >
        {coverLetter.roleTitle && (
          <div
            style={{
              marginBottom: '20px',
              paddingBottom: '12px',
              borderBottom: `2px solid ${colors.primary}`,
            }}
          >
            <div
              style={{
                fontSize: '7.8pt',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: colors.primary,
                marginBottom: '3px',
              }}
            >
              {letterDefaults.rePrefix}
            </div>
            <div
              style={{
                fontFamily: headingFamily,
                fontSize: `${Math.round(baseFontPt * 1.38 * 10) / 10}pt`,
                fontWeight: 600,
                color: colors.headings,
                lineHeight: 1.25,
              }}
            >
              {coverLetter.roleTitle}
            </div>
          </div>
        )}

        <LetterBodyAndSignature ctx={ctx} hideReBlock showSignatureRule />
      </div>
    </>
  );
}

/** Full-width dark/primary banner header cover-letter layout. */
export function BoldHeaderLayout({ ctx }: { ctx: CoverLetterRenderContext }) {
  const {
    colors,
    inverseHeadingInk,
    marginTopPx,
    marginRightPx,
    marginBottomPx,
    marginLeftPx,
    asPreview,
    senderName,
    headingFamily,
    nameSizePt,
    typography,
    senderMeta,
  } = ctx;

  return (
    <>
      <header
        style={{
          backgroundColor: colors.primary,
          color: inverseHeadingInk,
          padding: `${Math.max(28, marginTopPx * 0.62)}px ${marginRightPx}px 22px ${marginLeftPx}px`,
          borderBottom: `3px solid ${hexToRgba(colors.accent, 0.4)}`,
        }}
      >
        <SenderNameHeading
          asPreview={asPreview}
          senderName={senderName}
          style={{
            fontFamily: headingFamily,
            fontSize: `${nameSizePt}pt`,
            fontWeight: typography.fontWeight.heading,
            letterSpacing: `${typography.headingLetterSpacingEm}em`,
            color: inverseHeadingInk,
            margin: 0,
            lineHeight: 1.15,
          }}
        />
        {senderMeta.length > 0 && (
          <div style={{ marginTop: '10px' }}>
            <GridContacts ctx={ctx} items={senderMeta} showIcons inverse />
          </div>
        )}
      </header>

      <div
        style={{
          padding: `26px ${marginRightPx}px ${marginBottomPx}px ${marginLeftPx}px`,
        }}
      >
        <RecipientAndDateRow ctx={ctx} showInlineRe />
        <LetterBodyAndSignature ctx={ctx} hideReBlock />
      </div>
    </>
  );
}
