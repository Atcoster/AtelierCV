export interface PreviewFontPairing {
  id: string;
  label: string;
  headingFont: string;
  bodyFont: string;
}

export const PREVIEW_FONT_PAIRINGS: PreviewFontPairing[] = [
  { id: 'default', label: 'Template Default', headingFont: '', bodyFont: '' },
  { id: 'editorial-serif', label: 'Newsreader + Plus Jakarta Sans', headingFont: 'Newsreader', bodyFont: 'Plus Jakarta Sans' },
  { id: 'modern-geometric', label: 'Montserrat + Lato', headingFont: 'Montserrat', bodyFont: 'Lato' },
  { id: 'tech-spec', label: 'Space Grotesk + Inter', headingFont: 'Space Grotesk', bodyFont: 'Inter' },
  { id: 'executive-prestige', label: 'Playfair Display + IBM Plex Sans', headingFont: 'Playfair Display', bodyFont: 'IBM Plex Sans' },
  { id: 'humanist-sans', label: 'DM Sans + Plus Jakarta Sans', headingFont: 'DM Sans', bodyFont: 'Plus Jakarta Sans' },
  { id: 'corporate-classic', label: 'Merriweather + Source Sans 3', headingFont: 'Merriweather', bodyFont: 'Source Sans 3' },
  { id: 'creative-studio', label: 'Raleway + Roboto', headingFont: 'Raleway', bodyFont: 'Roboto' },
  { id: 'artisan-serif', label: 'Fraunces + Manrope', headingFont: 'Fraunces', bodyFont: 'Manrope' },
  { id: 'avant-studio', label: 'Syne + Outfit', headingFont: 'Syne', bodyFont: 'Outfit' },
  { id: 'neo-grotesque', label: 'Bricolage Grotesque + Inter', headingFont: 'Bricolage Grotesque', bodyFont: 'Inter' },
  { id: 'atelier-classic', label: 'Cormorant Garamond + Plus Jakarta Sans', headingFont: 'Cormorant Garamond', bodyFont: 'Plus Jakarta Sans' },
  { id: 'vogue-editorial', label: 'Bodoni Moda + Work Sans', headingFont: 'Bodoni Moda', bodyFont: 'Work Sans' },
  { id: 'nordic-tech', label: 'Sora + Figtree', headingFont: 'Sora', bodyFont: 'Figtree' },
  { id: 'minimal-serif', label: 'Instrument Serif + DM Sans', headingFont: 'Instrument Serif', bodyFont: 'DM Sans' },
  { id: 'heritage-crest', label: 'Cinzel + Lato', headingFont: 'Cinzel', bodyFont: 'Lato' },
  { id: 'contemporary-sans', label: 'Outfit + Urbanist', headingFont: 'Outfit', bodyFont: 'Urbanist' },
];
