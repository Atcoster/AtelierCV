import {
  fetchExternalSafe,
  sanitizePlainText,
  sanitizeSafeUrl,
} from '@/lib/security';
import { extractPaletteFromStyles } from './company-color-parser';
import type { CompanySiteVisualHints } from './company-types';

function resolveRelativeUrl(candidate: string | undefined, baseUrl: string): string | null {
  if (!candidate) return null;
  try {
    const resolved = new URL(candidate.trim(), baseUrl).toString();
    return sanitizeSafeUrl(resolved, ['https:', 'http:']) || null;
  } catch {
    return null;
  }
}

async function fetchSameOriginStyles(html: string, finalPageUrl: string): Promise<string[]> {
  const finalOrigin = new URL(finalPageUrl).origin;
  const stylesheetUrls: string[] = [];
  for (const tagMatch of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = tagMatch[0];
    if (!/rel=["'][^"']*\bstylesheet\b[^"']*["']/i.test(tag)) continue;
    const href = tag.match(/href=["']([^"']+)["']/i)?.[1];
    if (!href) continue;
    try {
      const resolvedCss = new URL(href.trim(), finalPageUrl);
      if (
        (resolvedCss.protocol === 'http:' || resolvedCss.protocol === 'https:') &&
        resolvedCss.origin === finalOrigin &&
        !stylesheetUrls.includes(resolvedCss.toString())
      ) {
        stylesheetUrls.push(resolvedCss.toString());
      }
    } catch {
      // Ignore invalid stylesheet href
    }
    if (stylesheetUrls.length >= 2) break;
  }

  const externalStyles: string[] = [];
  for (const cssUrl of stylesheetUrls) {
    try {
      const cssRes = await fetchExternalSafe(cssUrl, {
        timeoutMs: 4000,
        maxBytes: 512 * 1024,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; AtelierCV-CompanyAnalyzer/1.0)',
          Accept: 'text/css,*/*;q=0.1',
        },
      });
      if (cssRes.ok && cssRes.text) externalStyles.push(cssRes.text);
    } catch {
      // Ignore individual stylesheet fetch failures without failing homepage analysis
    }
  }
  return externalStyles;
}

function extractFontFamilyHints(html: string, styleBlocks: string): string[] {
  const fontHintsSet = new Set<string>();
  const googleFontLinks = html.matchAll(/fonts\.googleapis\.com\/css2?\?[^"']*family=([^"'&]+)/gi);
  for (const m of googleFontLinks) {
    const fam = decodeURIComponent(m[1] ?? '').split(':')[0]?.replace(/\+/g, ' ').trim();
    if (fam) fontHintsSet.add(fam);
  }
  const cssFontMatches = styleBlocks.matchAll(/font-family\s*:\s*([^;}{]+)/gi);
  for (const m of cssFontMatches) {
    const firstFont = m[1]?.split(',')[0]?.replace(/['"]/g, '').trim();
    if (
      firstFont &&
      firstFont.length > 2 &&
      firstFont.length < 40 &&
      !/^(system-ui|sans-serif|serif|monospace|inherit|initial|var\()/i.test(firstFont)
    ) {
      fontHintsSet.add(firstFont);
    }
  }
  return Array.from(fontHintsSet).slice(0, 6);
}

/** Extracts visual color tokens, font hints, and metadata URLs from fetched company HTML and same-origin CSS. */
export async function extractVisualHintsFromHtml(
  html: string,
  finalPageUrl: string,
  sourceUrl: string,
): Promise<CompanySiteVisualHints> {
  const pageTitle = sanitizePlainText(
    html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '',
    200,
  );
  const metaDesc = sanitizePlainText(
    html.match(
      /<meta[^>]+(?:name|property)=["'](?:description|og:description)["'][^>]+content=["']([^"']+)["']/i,
    )?.[1] ?? '',
    500,
  );
  const themeColorRaw = html.match(
    /<meta[^>]+name=["']theme-color["'][^>]+content=["']([^"']+)["']/i,
  )?.[1];
  const ogImageRaw = html.match(
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
  )?.[1];
  const faviconRaw = html.match(
    /<link[^>]+rel=["'](?:shortcut )?icon["'][^>]+href=["']([^"']+)["']/i,
  )?.[1];

  const inlineStyles = Array.from(html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi))
    .map((m) => m[1] ?? '')
    .join('\n');
  const externalStyles = await fetchSameOriginStyles(html, finalPageUrl);
  const styleBlocks = [inlineStyles, ...externalStyles].join('\n');

  const palette = extractPaletteFromStyles(styleBlocks, themeColorRaw);
  const fontFamilyHints = extractFontFamilyHints(html, styleBlocks);

  return {
    faviconUrl: resolveRelativeUrl(faviconRaw, sourceUrl),
    logoMetadataUrl: resolveRelativeUrl(ogImageRaw, sourceUrl),
    primaryHex: palette.primaryHex,
    secondaryHex: palette.secondaryHex,
    extractedHexTokens: palette.extractedHexTokens,
    fontFamilyHints,
    pageTitle,
    metaDescription: metaDesc,
  };
}
