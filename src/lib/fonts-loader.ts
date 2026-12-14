const FONT_LOADERS: Record<string, () => Promise<unknown>> = {
  Inter: () =>
    Promise.all([
      import('@fontsource-variable/inter/opsz.css'),
      import('@fontsource-variable/inter/opsz-italic.css'),
    ]),
  'DM Sans': () =>
    Promise.all([
      import('@fontsource-variable/dm-sans/opsz.css'),
      import('@fontsource-variable/dm-sans/opsz-italic.css'),
    ]),
  'Source Sans 3': () =>
    Promise.all([
      import('@fontsource-variable/source-sans-3/index.css'),
      import('@fontsource-variable/source-sans-3/wght-italic.css'),
    ]),
  'IBM Plex Sans': () =>
    Promise.all([
      import('@fontsource/ibm-plex-sans/400.css'),
      import('@fontsource/ibm-plex-sans/400-italic.css'),
      import('@fontsource/ibm-plex-sans/500.css'),
      import('@fontsource/ibm-plex-sans/600.css'),
      import('@fontsource/ibm-plex-sans/700.css'),
    ]),
  'Playfair Display': () =>
    Promise.all([
      import('@fontsource-variable/playfair-display/index.css'),
      import('@fontsource-variable/playfair-display/wght-italic.css'),
    ]),
  Merriweather: () =>
    Promise.all([
      import('@fontsource/merriweather/400.css'),
      import('@fontsource/merriweather/400-italic.css'),
      import('@fontsource/merriweather/700.css'),
      import('@fontsource/merriweather/700-italic.css'),
    ]),
  Lora: () =>
    Promise.all([
      import('@fontsource-variable/lora/index.css'),
      import('@fontsource-variable/lora/wght-italic.css'),
    ]),
  'Libre Baskerville': () =>
    Promise.all([
      import('@fontsource/libre-baskerville/400.css'),
      import('@fontsource/libre-baskerville/400-italic.css'),
      import('@fontsource/libre-baskerville/700.css'),
    ]),
  'Space Grotesk': () => import('@fontsource-variable/space-grotesk/index.css'),
  Montserrat: () =>
    Promise.all([
      import('@fontsource-variable/montserrat/index.css'),
      import('@fontsource-variable/montserrat/wght-italic.css'),
    ]),
  Lato: () =>
    Promise.all([
      import('@fontsource/lato/400.css'),
      import('@fontsource/lato/400-italic.css'),
      import('@fontsource/lato/700.css'),
      import('@fontsource/lato/700-italic.css'),
    ]),
  Raleway: () =>
    Promise.all([
      import('@fontsource-variable/raleway/index.css'),
      import('@fontsource-variable/raleway/wght-italic.css'),
    ]),
  Roboto: () =>
    Promise.all([
      import('@fontsource/roboto/400.css'),
      import('@fontsource/roboto/400-italic.css'),
      import('@fontsource/roboto/500.css'),
      import('@fontsource/roboto/700.css'),
      import('@fontsource/roboto/700-italic.css'),
    ]),
  Fraunces: () =>
    Promise.all([
      import('@fontsource-variable/fraunces/opsz.css'),
      import('@fontsource-variable/fraunces/opsz-italic.css'),
    ]),
  'Cormorant Garamond': () =>
    Promise.all([
      import('@fontsource-variable/cormorant-garamond/index.css'),
      import('@fontsource-variable/cormorant-garamond/wght-italic.css'),
    ]),
  'Instrument Serif': () =>
    Promise.all([
      import('@fontsource/instrument-serif/400.css'),
      import('@fontsource/instrument-serif/400-italic.css'),
    ]),
  'Bodoni Moda': () =>
    Promise.all([
      import('@fontsource-variable/bodoni-moda/opsz.css'),
      import('@fontsource-variable/bodoni-moda/opsz-italic.css'),
    ]),
  Cinzel: () => import('@fontsource-variable/cinzel/index.css'),
  Syne: () => import('@fontsource-variable/syne/index.css'),
  'Bricolage Grotesque': () => import('@fontsource-variable/bricolage-grotesque/opsz.css'),
  Sora: () => import('@fontsource-variable/sora/index.css'),
  Outfit: () => import('@fontsource-variable/outfit/index.css'),
  Urbanist: () =>
    Promise.all([
      import('@fontsource-variable/urbanist/index.css'),
      import('@fontsource-variable/urbanist/wght-italic.css'),
    ]),
  Archivo: () =>
    Promise.all([
      import('@fontsource-variable/archivo/index.css'),
      import('@fontsource-variable/archivo/wght-italic.css'),
    ]),
  Manrope: () => import('@fontsource-variable/manrope/index.css'),
  Figtree: () =>
    Promise.all([
      import('@fontsource-variable/figtree/index.css'),
      import('@fontsource-variable/figtree/wght-italic.css'),
    ]),
  'Work Sans': () =>
    Promise.all([
      import('@fontsource-variable/work-sans/index.css'),
      import('@fontsource-variable/work-sans/wght-italic.css'),
    ]),
  Poppins: () =>
    Promise.all([
      import('@fontsource/poppins/400.css'),
      import('@fontsource/poppins/400-italic.css'),
      import('@fontsource/poppins/500.css'),
      import('@fontsource/poppins/600.css'),
      import('@fontsource/poppins/700.css'),
      import('@fontsource/poppins/700-italic.css'),
    ]),
  'Fira Code': () => import('@fontsource-variable/fira-code/index.css'),
};

const loadedFontPromises = new Map<string, Promise<void>>();

/** Dynamically loads offline `@fontsource` CSS for a CV font family on demand (cached). */
export function ensureCvFontLoaded(name: string): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  const loader = FONT_LOADERS[name];
  if (!loader) return Promise.resolve();
  const existing = loadedFontPromises.get(name);
  if (existing) return existing;

  const promise = loader()
    .then(() => undefined)
    .catch(() => undefined);
  loadedFontPromises.set(name, promise);
  return promise;
}

/** Loads a list of CV font families concurrently on demand. */
export function ensureCvFontsLoaded(names: Array<string | undefined>): Promise<void> {
  const tasks: Array<Promise<void>> = [];
  for (const name of names) {
    if (name) tasks.push(ensureCvFontLoaded(name));
  }
  return Promise.all(tasks).then(() => undefined);
}
