import type { CVDocument } from '@/types';
import { LOCALE_META } from '@/lib/i18n/locales';
import { compileCustomTemplateToAst } from '@/lib/templates/html-template/compiler';
import { scopeCustomTemplateCss } from '@/lib/templates/html-template/css-scoper';
import { serializeSafeAstToHtml } from '@/lib/templates/html-template/sanitizer';
import { escapeHtml, renderHtmlCvSection, sanitizeExternalHref } from './html-sections';
import { collectCvContactItems, createCvExportContext } from './shared';

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

function sanitizeHexColor(raw: string | undefined, fallback: string): string {
  const candidate = raw?.trim() ?? '';
  return HEX_COLOR_RE.test(candidate) ? candidate : fallback;
}

function renderContactLink(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || /^(?:javascript|vbscript|data):/i.test(trimmed)) {
    return '';
  }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return `<a href="mailto:${escapeHtml(trimmed)}">${escapeHtml(trimmed)}</a>`;
  }
  const safeUrl = sanitizeExternalHref(trimmed);
  if (safeUrl) {
    return `<a href="${escapeHtml(safeUrl)}" rel="noopener noreferrer">${escapeHtml(trimmed)}</a>`;
  }
  return `<span>${escapeHtml(trimmed)}</span>`;
}

/**
 * Generates a 100% offline, single-file responsive & print-ready HTML portfolio document
 * with zero external font CDNs, scripts, or tracking requests.
 */
export function exportCvToHtml(cv: CVDocument): string {
  const ctx = createCvExportContext(cv);
  const p = ctx.profile;
  const fullName = p.personalDetails.fullName || cv.title || 'Curriculum Vitae';
  const langCode = LOCALE_META[ctx.locale]?.bcp47 ?? 'en';

  const primary = sanitizeHexColor(cv.designConfig.colors.primary, '#1b4332');
  const ink = sanitizeHexColor(cv.designConfig.colors.headings, '#181613');
  const bodyColor = sanitizeHexColor(cv.designConfig.colors.body, '#2c2824');
  const muted = sanitizeHexColor(cv.designConfig.colors.muted, '#6e685f');
  const paperBg = sanitizeHexColor(cv.designConfig.colors.background, '#ffffff');
  const border = sanitizeHexColor(cv.designConfig.colors.borders, '#e5e1d8');

  const customTpl = cv.designConfig.customHtmlTemplate;
  if (customTpl && !cv.designConfig.atsFriendlyMode) {
    const scopeId = 'export-sheet';
    const compiledHtml = serializeSafeAstToHtml(
      compileCustomTemplateToAst(customTpl.html, p, cv.designConfig),
    );
    const scopedCss = scopeCustomTemplateCss(customTpl.css, scopeId);
    const accent = sanitizeHexColor(cv.designConfig.colors.accent, primary);
    const surface = sanitizeHexColor(cv.designConfig.colors.surface, '#faf9f6');
    return `<!DOCTYPE html>
<html lang="${escapeHtml(langCode)}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(fullName)} — CV</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 24px 16px; background: #f3f1ec; }
  .cv-custom-scope[data-cv-scope="${scopeId}"] {
    max-width: 820px; margin: 0 auto; background: var(--cv-bg); box-shadow: 0 8px 30px rgba(24,22,19,0.06);
    --cv-primary: ${primary}; --cv-accent: ${accent}; --cv-bg: ${paperBg}; --cv-surface: ${surface};
    --cv-headings: ${ink}; --cv-text: ${bodyColor}; --cv-muted: ${muted}; --cv-border: ${border};
    --cv-font-heading: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    --cv-font-body: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    --cv-font-size: ${cv.designConfig.typography.fontSizePt}pt;
  }
  ${scopedCss}
  @media print { body { background: #fff; padding: 0; } .cv-custom-scope { box-shadow: none; max-width: none; } }
</style>
</head>
<body>
  <div class="cv-custom-scope" data-cv-scope="${scopeId}">${compiledHtml}</div>
</body>
</html>
`;
  }

  const contactItems = collectCvContactItems(p)
    .map(renderContactLink)
    .filter(Boolean)
    .join(' · ');
  const sectionsHtml = ctx.visibleSectionKeys
    .map((key) => renderHtmlCvSection(key, ctx))
    .filter(Boolean)
    .join('\n');

  return `<!DOCTYPE html>
<html lang="${escapeHtml(langCode)}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(fullName)} — CV</title>
<style>
  :root { --accent: ${primary}; --ink: ${ink}; --body: ${bodyColor}; --muted: ${muted}; --paper: ${paperBg}; --border: ${border}; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 28px 16px; background: #f3f1ec; color: var(--body); font: 15px/1.55 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  .sheet { max-width: 820px; margin: 0 auto; background: var(--paper); border: 1px solid var(--border); border-radius: 10px; padding: 38px 42px; box-shadow: 0 8px 30px rgba(24,22,19,0.06); }
  header { border-bottom: 2px solid var(--accent); padding-bottom: 14px; margin-bottom: 22px; }
  h1 { margin: 0; font-size: 28px; line-height: 1.15; color: var(--ink); letter-spacing: -0.02em; }
  .headline { margin: 6px 0 0; font-size: 16px; font-weight: 500; color: var(--accent); }
  .contact { margin-top: 10px; font-size: 13px; color: var(--muted); }
  .contact a, .item-head a { color: var(--accent); text-decoration: none; }
  .contact a:hover, .item-head a:hover { text-decoration: underline; }
  .section { margin-top: 20px; }
  h2 { margin: 0 0 10px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--accent); border-bottom: 1px solid var(--border); padding-bottom: 4px; }
  .item { margin-bottom: 14px; }
  .item-head { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px; font-size: 14.5px; color: var(--ink); }
  .item-head span { font-size: 13px; color: var(--muted); }
  ul { margin: 6px 0 0 18px; padding: 0; }
  li { margin: 3px 0; }
  p { margin: 6px 0 0; }
  .muted { font-size: 12.5px; color: var(--muted); }
  .tags { display: flex; flex-wrap: wrap; gap: 6px; }
  .tag { border: 1px solid var(--border); border-radius: 999px; padding: 2px 10px; font-size: 12.5px; background: rgba(0,0,0,0.02); }
  blockquote { margin: 8px 0 0; padding-left: 12px; border-left: 3px solid var(--accent); font-style: italic; }
  blockquote footer { margin-top: 4px; font-style: normal; font-size: 12.5px; color: var(--muted); }
  @media print { body { background: #fff; padding: 0; } .sheet { border: none; border-radius: 0; box-shadow: none; padding: 0; max-width: none; } }
</style>
</head>
<body>
  <main class="sheet">
    <header>
      <h1>${escapeHtml(fullName)}</h1>
      ${p.headline ? `<p class="headline">${escapeHtml(p.headline)}</p>` : ''}
      ${contactItems ? `<div class="contact">${contactItems}</div>` : ''}
    </header>
    ${sectionsHtml}
  </main>
</body>
</html>
`;
}
