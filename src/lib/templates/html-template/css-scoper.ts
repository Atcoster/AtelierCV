const SAFE_SCOPE_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;

const DANGEROUS_URL_RE = /url\s*\(\s*(['"]?)(?!\s*data:image\/(?:png|jpeg|jpg|webp);base64,)[^)]*\)/gi;

function sanitizeCssDeclarations(rawDecls: string): string {
  return rawDecls
    .replace(/expression\s*\([^)]*\)/gi, 'none')
    .replace(/-moz-binding\s*:[^;]+;?/gi, '')
    .replace(/behavior\s*:[^;]+;?/gi, '')
    .replace(DANGEROUS_URL_RE, 'none')
    .trim();
}

function prefixSelectorList(selectorText: string, scopeAttr: string): string {
  const parts = selectorText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return parts
    .map((sel) => {
      if (
        sel === ':root' ||
        sel === 'html' ||
        sel === 'body' ||
        sel === '.sheet' ||
        sel === '.page'
      ) {
        return scopeAttr;
      }
      if (sel.startsWith(scopeAttr)) return sel;
      return `${scopeAttr} ${sel}`;
    })
    .join(', ');
}

function findMatchingBrace(css: string, openIdx: number): number {
  let depth = 0;
  for (let i = openIdx; i < css.length; i++) {
    const ch = css[i];
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return css.length - 1;
}

function scopeCssBlock(css: string, scopeAttr: string): string {
  let out = '';
  let i = 0;

  while (i < css.length) {
    const openIdx = css.indexOf('{', i);
    if (openIdx < 0) break;

    const prelude = css.slice(i, openIdx).trim();
    const closeIdx = findMatchingBrace(css, openIdx);
    const inner = css.slice(openIdx + 1, closeIdx);
    i = closeIdx + 1;

    if (!prelude) continue;

    if (prelude.startsWith('@')) {
      const lower = prelude.toLowerCase();
      if (lower.startsWith('@media') || lower.startsWith('@supports')) {
        const scopedInner = scopeCssBlock(inner, scopeAttr);
        if (scopedInner) out += `${prelude} {\n${scopedInner}\n}\n`;
      } else if (lower.startsWith('@page')) {
        const cleanDecls = sanitizeCssDeclarations(inner);
        if (cleanDecls) out += `${prelude} { ${cleanDecls} }\n`;
      }
      // Drop @import, @charset, @font-face, @namespace silently
      continue;
    }

    const cleanDecls = sanitizeCssDeclarations(inner);
    if (!cleanDecls) continue;
    const scopedSel = prefixSelectorList(prelude, scopeAttr);
    if (!scopedSel) continue;
    out += `${scopedSel} { ${cleanDecls} }\n`;
  }

  return out.trim();
}

/**
 * Strips dangerous CSS constructs (@import, expression, external url()) and scopes
 * every selector under `.cv-custom-scope[data-cv-scope="<scopeId>"]`.
 */
export function scopeCustomTemplateCss(rawCss: string, rawScopeId: string): string {
  const scopeId = SAFE_SCOPE_ID_RE.test(rawScopeId) ? rawScopeId : 'cv-custom';
  const scopeAttr = `.cv-custom-scope[data-cv-scope="${scopeId}"]`;
  const stripped = rawCss
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@(?:import|charset|namespace)\b[^;]*(?:;|$)/gi, '')
    .slice(0, 24576);

  return scopeCssBlock(stripped, scopeAttr);
}
