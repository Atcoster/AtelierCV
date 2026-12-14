import * as React from 'react';
import { RecipientAndDateRow, SenderNameHeading } from './contact-and-recipient';
import { LetterBodyAndSignature } from './letter-body-and-signature';
import type { CoverLetterRenderContext } from './types';

/** Centered editorial masthead cover-letter layout with double bottom rule. */
export function EditorialLayout({ ctx }: { ctx: CoverLetterRenderContext }) {
  const {
    colors,
    asPreview,
    senderName,
    headingFamily,
    nameSizePt,
    typography,
    senderMeta,
    metaSizePt,
  } = ctx;

  return (
    <>
      <header
        style={{
          textAlign: 'center',
          paddingBottom: '14px',
          marginBottom: '24px',
          borderBottom: `3px double ${colors.primary}`,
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
            lineHeight: 1.18,
          }}
        />
        {senderMeta.length > 0 && (
          <div
            style={{
              marginTop: '8px',
              fontSize: `${metaSizePt}pt`,
              color: colors.secondary,
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '4px 12px',
            }}
          >
            {senderMeta.map((item, idx) => (
              <React.Fragment key={item.key}>
                {idx > 0 && (
                  <span
                    aria-hidden="true"
                    style={{
                      display: 'inline-block',
                      width: '1px',
                      height: '10px',
                      backgroundColor: colors.dividers,
                    }}
                  />
                )}
                <span>{item.label}</span>
              </React.Fragment>
            ))}
          </div>
        )}
      </header>

      <RecipientAndDateRow ctx={ctx} showInlineRe />
      <LetterBodyAndSignature ctx={ctx} hideReBlock />
    </>
  );
}
