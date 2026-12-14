import {
  GridContacts,
  RecipientAndDateRow,
  SenderNameHeading,
} from './contact-and-recipient';
import { LetterBodyAndSignature } from './letter-body-and-signature';
import type { CoverLetterRenderContext } from './types';

/** Executive cover-letter layout with top accent bar and structured contact grid. */
export function ExecutiveLayout({ ctx }: { ctx: CoverLetterRenderContext }) {
  const {
    colors,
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
      <div
        aria-hidden="true"
        style={{
          height: '8px',
          width: '100%',
          backgroundColor: colors.primary,
        }}
      />
      <div
        style={{
          padding: `${Math.max(24, marginTopPx * 0.56)}px ${marginRightPx}px ${marginBottomPx}px ${marginLeftPx}px`,
        }}
      >
        <header
          style={{
            paddingBottom: '14px',
            marginBottom: '22px',
            borderBottom: `1.5px solid ${colors.dividers}`,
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
              color: colors.headings,
              margin: 0,
              lineHeight: 1.16,
            }}
          />
          {senderMeta.length > 0 && (
            <div style={{ marginTop: '9px' }}>
              <GridContacts
                ctx={ctx}
                items={senderMeta}
                showIcons
                columns={Math.min(2, senderMeta.length)}
              />
            </div>
          )}
        </header>

        <RecipientAndDateRow ctx={ctx} showInlineRe={false} />
        <LetterBodyAndSignature ctx={ctx} showSignatureRule />
      </div>
    </>
  );
}

/** Modern split layout with a left accent stripe beside the sender masthead. */
export function ModernSplitLayout({ ctx }: { ctx: CoverLetterRenderContext }) {
  const {
    colors,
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
          borderLeft: `4.5px solid ${colors.accent}`,
          borderBottom: `1px solid ${colors.dividers}`,
          padding: '2px 0 14px 14px',
          marginBottom: '22px',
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
            color: colors.headings,
            margin: 0,
            lineHeight: 1.16,
          }}
        />
        {senderMeta.length > 0 && (
          <div style={{ marginTop: '8px' }}>
            <GridContacts
              ctx={ctx}
              items={senderMeta}
              showIcons
              columns={Math.min(3, senderMeta.length)}
            />
          </div>
        )}
      </header>

      <RecipientAndDateRow ctx={ctx} showInlineRe={false} />
      <LetterBodyAndSignature ctx={ctx} />
    </>
  );
}
