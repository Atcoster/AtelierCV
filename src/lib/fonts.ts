import './fonts-shell';

export { ensureCvFontLoaded, ensureCvFontsLoaded } from './fonts-loader';

export const CV_FONT_MAP: Record<string, string> = {
  Newsreader: 'var(--font-newsreader), Georgia, serif',
  'Plus Jakarta Sans': 'var(--font-jakarta), system-ui, sans-serif',
  'JetBrains Mono': 'var(--font-jetbrains-mono), ui-monospace, monospace',
  Inter: 'var(--font-inter), system-ui, sans-serif',
  'DM Sans': 'var(--font-dm-sans), system-ui, sans-serif',
  'Source Sans 3': 'var(--font-source-sans), system-ui, sans-serif',
  'IBM Plex Sans': 'var(--font-ibm-plex), system-ui, sans-serif',
  'Playfair Display': 'var(--font-playfair), Georgia, serif',
  Merriweather: 'var(--font-merriweather), Georgia, serif',
  Lora: 'var(--font-lora), Georgia, serif',
  'Libre Baskerville': 'var(--font-libre-baskerville), Georgia, serif',
  'Space Grotesk': 'var(--font-space-grotesk), system-ui, sans-serif',
  Montserrat: 'var(--font-montserrat), system-ui, sans-serif',
  Lato: 'var(--font-lato), system-ui, sans-serif',
  Raleway: 'var(--font-raleway), system-ui, sans-serif',
  Roboto: 'var(--font-roboto), system-ui, sans-serif',
  Fraunces: 'var(--font-fraunces), Georgia, serif',
  'Cormorant Garamond': 'var(--font-cormorant-garamond), Georgia, serif',
  'Instrument Serif': 'var(--font-instrument-serif), Georgia, serif',
  'Bodoni Moda': 'var(--font-bodoni-moda), Georgia, serif',
  Cinzel: 'var(--font-cinzel), Georgia, serif',
  Syne: 'var(--font-syne), system-ui, sans-serif',
  'Bricolage Grotesque': 'var(--font-bricolage-grotesque), system-ui, sans-serif',
  Sora: 'var(--font-sora), system-ui, sans-serif',
  Outfit: 'var(--font-outfit), system-ui, sans-serif',
  Urbanist: 'var(--font-urbanist), system-ui, sans-serif',
  Archivo: 'var(--font-archivo), system-ui, sans-serif',
  Manrope: 'var(--font-manrope), system-ui, sans-serif',
  Figtree: 'var(--font-figtree), system-ui, sans-serif',
  'Work Sans': 'var(--font-work-sans), system-ui, sans-serif',
  Poppins: 'var(--font-poppins), system-ui, sans-serif',
  'Fira Code': 'var(--font-fira-code), ui-monospace, monospace',
};

export function resolveCvFontFamily(name: string): string {
  return CV_FONT_MAP[name] ?? 'var(--font-jakarta), system-ui, sans-serif';
}
