import { CVContactIcon, inferContactIconType } from '../cv-icons';
import { SenderNameHeading } from './contact-and-recipient';
import { SidebarDateAndRecipient } from './sidebar-date-recipient';
import type { CoverLetterRenderContext } from './types';

/** Edge-to-edge 29.5% architectural left rail for the left-sidebar cover-letter layout. */
export function LeftSidebarRail({ ctx }: { ctx: CoverLetterRenderContext }) {
  const {
    colors,
    inverseHeadingInk,
    inverseMutedInk,
    inverseRuleColor,
    marginTopPx,
    marginBottomPx,
    headingFamily,
    baseFontPt,
    senderInitials,
    asPreview,
    senderName,
    typography,
    senderMeta,
    isDarkPrimary,
  } = ctx;

  return (
    <aside
      style={{
        width: '29.5%',
        flexShrink: 0,
        backgroundColor: colors.primary,
        color: inverseHeadingInk,
        padding: `${Math.max(36, marginTopPx)}px 22px ${marginBottomPx}px 24px`,
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '24px',
      }}
    >
      <div>
        <div
          aria-hidden="true"
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '6px',
            border: `1.5px solid ${inverseRuleColor}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: headingFamily,
            fontSize: `${Math.max(11, baseFontPt * 1.15)}pt`,
            fontWeight: 700,
            letterSpacing: '0.06em',
            color: inverseHeadingInk,
            marginBottom: '14px',
          }}
        >
          {senderInitials}
        </div>

        <SenderNameHeading
          asPreview={asPreview}
          senderName={senderName}
          style={{
            fontFamily: headingFamily,
            fontSize: `${Math.round(baseFontPt * 1.65 * 10) / 10}pt`,
            fontWeight: typography.fontWeight.heading,
            letterSpacing: `${typography.headingLetterSpacingEm}em`,
            color: inverseHeadingInk,
            margin: 0,
            lineHeight: 1.18,
          }}
        />

        {senderMeta.length > 0 && (
          <div
            style={{
              marginTop: '16px',
              paddingTop: '14px',
              borderTop: `1px solid ${inverseRuleColor}`,
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              fontSize: `${Math.max(7.9, baseFontPt * 0.8)}pt`,
              color: inverseMutedInk,
            }}
          >
            {senderMeta.map((item) => (
              <div
                key={item.key}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '7px',
                  minWidth: 0,
                  overflowWrap: 'anywhere',
                  lineHeight: 1.35,
                }}
              >
                <span style={{ marginTop: '2px', flexShrink: 0 }}>
                  <CVContactIcon
                    type={inferContactIconType(item.key, item.label)}
                    iconStyle="minimal"
                    accentColor={inverseHeadingInk}
                    tintColor="rgba(255,255,255,0.14)"
                    inverse={isDarkPrimary}
                  />
                </span>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        )}

        <SidebarDateAndRecipient ctx={ctx} />
      </div>

      <div
        aria-hidden="true"
        style={{
          height: '3px',
          width: '34px',
          backgroundColor: inverseRuleColor,
        }}
      />
    </aside>
  );
}
