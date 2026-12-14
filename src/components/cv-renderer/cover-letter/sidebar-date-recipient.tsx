import type { CoverLetterRenderContext } from './types';

/** Renders date and recipient details tucked inside the left-sidebar rail. */
export function SidebarDateAndRecipient({ ctx }: { ctx: CoverLetterRenderContext }) {
  const {
    inverseRuleColor,
    baseFontPt,
    formattedDate,
    inverseMutedInk,
    letterDefaults,
    monoFamily,
    inverseHeadingInk,
    coverLetter,
    resolvedRecipientTitle,
  } = ctx;

  return (
    <div
      style={{
        marginTop: '24px',
        paddingTop: '16px',
        borderTop: `1px solid ${inverseRuleColor}`,
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        fontSize: `${Math.max(8.2, baseFontPt * 0.84)}pt`,
      }}
    >
      {formattedDate && (
        <div>
          <div
            style={{
              fontSize: '7.4pt',
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              color: inverseMutedInk,
              opacity: 0.78,
              marginBottom: '2px',
            }}
          >
            {letterDefaults.dateLabel}
          </div>
          <div
            style={{
              fontFamily: monoFamily,
              fontVariantNumeric: 'tabular-nums lining-nums',
              color: inverseHeadingInk,
            }}
          >
            {formattedDate}
          </div>
        </div>
      )}

      {(coverLetter.recipientName || resolvedRecipientTitle || coverLetter.companyName) && (
        <div style={{ marginTop: '4px' }}>
          {(coverLetter.recipientName || resolvedRecipientTitle) && (
            <div style={{ fontWeight: 600, color: inverseHeadingInk }}>
              {coverLetter.recipientName || resolvedRecipientTitle}
            </div>
          )}
          {coverLetter.recipientName && resolvedRecipientTitle && (
            <div style={{ color: inverseMutedInk }}>{resolvedRecipientTitle}</div>
          )}
          {coverLetter.companyName && (
            <div style={{ color: inverseMutedInk, marginTop: '2px' }}>
              {coverLetter.companyName}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
