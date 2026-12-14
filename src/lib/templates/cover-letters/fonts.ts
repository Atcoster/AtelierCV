export const ALLOWED_COVER_LETTER_FONTS = new Set([
  'Newsreader',
  'Plus Jakarta Sans',
  'Inter',
  'DM Sans',
  'Source Sans 3',
  'IBM Plex Sans',
  'Playfair Display',
  'Merriweather',
  'Lora',
  'Libre Baskerville',
  'Space Grotesk',
  'Montserrat',
  'Lato',
  'Raleway',
  'Roboto',
  'Fraunces',
  'Cormorant Garamond',
  'Instrument Serif',
  'Bodoni Moda',
  'Cinzel',
  'Syne',
  'Bricolage Grotesque',
  'Sora',
  'Outfit',
  'Urbanist',
  'Archivo',
  'Manrope',
  'Figtree',
  'Work Sans',
  'Poppins',
]);

export function parseFontPairing(fontPairing?: string): {
  headingFont: string;
  bodyFont: string;
} {
  const parts = (fontPairing ?? '')
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean);
  const headingCandidate = parts[0] ?? 'Newsreader';
  const bodyCandidate = parts[1] ?? 'Plus Jakarta Sans';
  return {
    headingFont: ALLOWED_COVER_LETTER_FONTS.has(headingCandidate)
      ? headingCandidate
      : 'Newsreader',
    bodyFont: ALLOWED_COVER_LETTER_FONTS.has(bodyCandidate)
      ? bodyCandidate
      : 'Plus Jakarta Sans',
  };
}

export function sanitizeFontPairing(fontPairing?: string): string {
  const { headingFont, bodyFont } = parseFontPairing(fontPairing);
  return `${headingFont} + ${bodyFont}`;
}
