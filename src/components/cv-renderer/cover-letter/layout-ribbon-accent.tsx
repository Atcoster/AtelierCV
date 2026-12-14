import { CVContactIcon, inferContactIconType } from '../cv-icons';
import { RecipientAndDateRow, SenderNameHeading } from './contact-and-recipient';
import { LetterBodyAndSignature } from './letter-body-and-signature';
import type { CoverLetterRenderContext } from './types';

/** Two-tone ribbon header cover-letter layout with right-aligned contact metadata. */
export function RibbonAccentLayout({ ctx }: { ctx: CoverLetterRenderContext }) {
  const {
    colors,
    softAccentSurface,
    mediumAccentBorder,
    marginRightPx,
    marginBottomPx,
    marginLeftPx,
    asPreview,
    senderName,
    headingFamily,
    nameSizePt,
    typography,
    coverLetter,
    baseFontPt,
    senderMeta,
    metaSizePt,
    iconTint,
  } = ctx;

  return (
    <>
      <div
        aria-hidden="true"
        style={{
          height: '6px',
          width: '100%',
          backgroundColor: colors.primary,
        }}
      />
      <header
        style={{
          backgroundColor: softAccentSurface,
          borderBottom: `1.5px solid ${mediumAccentBorder}`,
          padding: `22px ${marginRightPx}px 18px ${marginLeftPx}px`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '20px',
        }}
      >
        <div style={{ minWidth: 0 }}>
          <SenderNameHeading
            asPreview={asPreview}
            senderName={senderName}
            style={{
              fontFamily: headingFamily,
              fontSize: `${Math.round(nameSizePt * 0.96 * 10) / 10}pt`,
              fontWeight: typography.fontWeight.heading,
              letterSpacing: `${typography.headingLetterSpacingEm}em`,
              color: colors.headings,
              margin: 0,
              lineHeight: 1.18,
            }}
          />
          {coverLetter.roleTitle && (
            <div
              style={{
                marginTop: '4px',
                fontSize: `${Math.max(8.2, baseFontPt * 0.84)}pt`,
                fontWeight: 600,
                color: colors.primary,
              }}
            >
              {coverLetter.roleTitle}
            </div>
          )}
        </div>

        {senderMeta.length > 0 && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: '4px',
              fontSize: `${metaSizePt}pt`,
              color: colors.secondary,
              flexShrink: 0,
              textAlign: 'right',
            }}
          >
            {senderMeta.map((item) => (
              <span
                key={item.key}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <span>{item.label}</span>
                <CVContactIcon
                  type={inferContactIconType(item.key, item.label)}
                  iconStyle="minimal"
                  accentColor={colors.accent}
                  tintColor={iconTint}
                />
              </span>
            ))}
          </div>
        )}
      </header>

      <div
        style={{
          padding: `24px ${marginRightPx}px ${marginBottomPx}px ${marginLeftPx}px`,
        }}
      >
        <RecipientAndDateRow ctx={ctx} showInlineRe={false} />
        <LetterBodyAndSignature ctx={ctx} showSignatureRule />
      </div>
    </>
  );
}
