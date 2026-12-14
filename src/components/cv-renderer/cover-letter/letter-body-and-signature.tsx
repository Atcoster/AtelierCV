import type { CoverLetterRenderContext } from './types';

/** Renders the optional RE banner, salutation, letter paragraphs, and signature footer. */
export function LetterBodyAndSignature({
  ctx,
  hideReBlock,
  showSignatureRule,
}: {
  ctx: CoverLetterRenderContext;
  hideReBlock?: boolean;
  showSignatureRule?: boolean;
}) {
  const {
    coverLetter,
    activeLayout,
    softAccentSurface,
    mediumAccentBorder,
    colors,
    baseFontPt,
    letterDefaults,
    resolvedSalutation,
    resolvedSignOff,
    headingFamily,
    signatureDisplayName,
  } = ctx;
  const content = coverLetter.content;

  return (
    <>
      {!hideReBlock && coverLetter.roleTitle && (
        <div
          style={{
            marginBottom: '18px',
            padding:
              activeLayout === 'executive' || activeLayout === 'modern-split'
                ? '7px 11px'
                : activeLayout === 'ribbon-accent'
                  ? '6px 0 8px 0'
                  : '0',
            backgroundColor:
              activeLayout === 'executive' || activeLayout === 'modern-split'
                ? softAccentSurface
                : undefined,
            borderLeft:
              activeLayout === 'executive' || activeLayout === 'modern-split'
                ? `3px solid ${colors.accent}`
                : undefined,
            borderBottom:
              activeLayout === 'ribbon-accent' ? `1px solid ${mediumAccentBorder}` : undefined,
            fontSize: `${Math.max(8.8, baseFontPt * 0.92)}pt`,
            fontWeight: 600,
            color: colors.primary,
            letterSpacing: activeLayout === 'minimal' ? '0.02em' : undefined,
          }}
        >
          {letterDefaults.rePrefix} {coverLetter.roleTitle}
        </div>
      )}

      {/* Salutation & Letter Body */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <p style={{ margin: 0, fontWeight: 600, color: colors.headings }}>{resolvedSalutation}</p>

        {content.openingParagraph.trim() && (
          <p style={{ margin: 0, color: colors.body }}>{content.openingParagraph.trim()}</p>
        )}

        {content.bodyParagraphs
          .filter((p) => p.trim().length > 0)
          .map((paragraph, idx) => (
            <p key={idx} style={{ margin: 0, color: colors.body }}>
              {paragraph.trim()}
            </p>
          ))}

        {content.closingParagraph.trim() && (
          <p style={{ margin: 0, color: colors.body }}>{content.closingParagraph.trim()}</p>
        )}
      </div>

      {/* Sign-off */}
      <footer style={{ marginTop: '24px' }}>
        <p style={{ margin: 0, color: colors.body }}>{resolvedSignOff}</p>
        {showSignatureRule && (
          <div
            aria-hidden="true"
            style={{
              width: '48px',
              height: '2px',
              backgroundColor: colors.accent,
              marginTop: '14px',
              marginBottom: '6px',
            }}
          />
        )}
        <p
          style={{
            margin: showSignatureRule ? '0' : '16px 0 0 0',
            fontFamily: headingFamily,
            fontSize: `${Math.round(baseFontPt * 1.2 * 10) / 10}pt`,
            fontWeight: 600,
            color: colors.headings,
          }}
        >
          {signatureDisplayName}
        </p>
      </footer>
    </>
  );
}
