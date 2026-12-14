import { GridContacts, SenderNameHeading } from './contact-and-recipient';
import { LetterBodyAndSignature } from './letter-body-and-signature';
import type { CoverLetterRenderContext } from './types';

/** Minimal Swiss-inspired cover-letter layout with right-aligned header date. */
export function MinimalLayout({ ctx }: { ctx: CoverLetterRenderContext }) {
  const {
    colors,
    asPreview,
    senderName,
    headingFamily,
    nameSizePt,
    typography,
    senderMeta,
    formattedDate,
    letterDefaults,
    monoFamily,
    dateSizePt,
    coverLetter,
    resolvedRecipientTitle,
  } = ctx;

  return (
    <>
      <header
        style={{
          paddingBottom: '14px',
          marginBottom: '26px',
          borderBottom: `1px solid ${colors.dividers}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '16px',
        }}
      >
        <div style={{ minWidth: 0 }}>
          <SenderNameHeading
            asPreview={asPreview}
            senderName={senderName}
            style={{
              fontFamily: headingFamily,
              fontSize: `${Math.round(nameSizePt * 0.92 * 10) / 10}pt`,
              fontWeight: typography.fontWeight.heading,
              letterSpacing: '-0.02em',
              color: colors.headings,
              margin: 0,
              lineHeight: 1.15,
            }}
          />
          {senderMeta.length > 0 && (
            <div style={{ marginTop: '8px' }}>
              <GridContacts
                ctx={ctx}
                items={senderMeta}
                showIcons={false}
                columns={Math.min(3, senderMeta.length)}
              />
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
      </header>

      {/* Tight Swiss Recipient & Subject Grid */}
      <div style={{ marginBottom: '20px' }}>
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
      </div>

      <LetterBodyAndSignature ctx={ctx} />
    </>
  );
}
