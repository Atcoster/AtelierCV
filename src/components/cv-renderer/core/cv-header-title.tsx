import type { CVColorConfig, CVTypographyConfig } from '@/types';

export function HeaderNameAndHeadline({
  fullName,
  headline,
  showHeadline,
  asPreview,
  isCentered,
  isFullBand,
  typography,
  headingFamily,
  monoFamily,
  headerTextColor,
  headlineColor,
  sourceBadge,
  colors,
}: {
  fullName: string;
  headline: string;
  showHeadline: boolean;
  asPreview: boolean;
  isCentered: boolean;
  isFullBand: boolean;
  typography: CVTypographyConfig;
  headingFamily: string;
  monoFamily: string;
  headerTextColor: string;
  headlineColor: string;
  sourceBadge: string | null;
  colors: CVColorConfig;
}) {
  const NameTag = asPreview ? 'div' : 'h1';
  const nameFontSize = `${Math.round(typography.fontSizePt * typography.headingScale * 1.52 * 10) / 10}pt`;
  const headlineFontSize = `${Math.round(typography.fontSizePt * 1.06 * 10) / 10}pt`;

  return (
    <>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'baseline',
          justifyContent: isCentered ? 'center' : 'space-between',
          gap: '6px',
        }}
      >
        <NameTag
          style={{
            fontFamily: headingFamily,
            fontSize: nameFontSize,
            fontWeight: typography.fontWeight.heading,
            letterSpacing: `${typography.headingLetterSpacingEm}em`,
            textTransform: typography.textTransform,
            color: headerTextColor,
            lineHeight: 1.15,
            margin: 0,
            overflowWrap: 'break-word',
          }}
        >
          {fullName}
        </NameTag>
        {sourceBadge && (
          <span
            style={{
              fontFamily: monoFamily,
              fontSize: '7.5pt',
              padding: '1px 6px',
              borderRadius: '9999px',
              backgroundColor: isFullBand ? 'rgba(255,255,255,0.16)' : colors.surface,
              border: `1px solid ${isFullBand ? 'rgba(255,255,255,0.3)' : colors.borders}`,
              color: isFullBand ? '#FFFFFF' : colors.muted,
              flexShrink: 0,
            }}
          >
            {sourceBadge}
          </span>
        )}
      </div>
      {showHeadline && headline.trim() && (
        <p
          style={{
            fontSize: headlineFontSize,
            fontWeight: 500,
            color: headlineColor,
            marginTop: '4px',
            marginBottom: 0,
            lineHeight: 1.32,
            overflowWrap: 'break-word',
          }}
        >
          {headline.trim()}
        </p>
      )}
    </>
  );
}
