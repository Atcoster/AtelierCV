export interface SafeTextNode {
  kind: 'text';
  text: string;
}

export interface SafeElementNode {
  kind: 'element';
  tag: string;
  attrs: Record<string, string>;
  children: SafeHtmlNode[];
}

export type SafeHtmlNode = SafeTextNode | SafeElementNode;

const ALLOWED_TAGS = new Set([
  'div', 'section', 'header', 'footer', 'aside', 'main', 'article',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'ul', 'ol', 'li',
  'strong', 'em', 'small', 'br', 'hr', 'a', 'img',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
]);

const VOID_TAGS = new Set(['br', 'hr', 'img']);
const STRIP_WITH_CONTENT_TAGS = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'template',
]);
const ALLOWED_ATTRS = new Set([
  'class', 'id', 'data-cv-section', 'data-cv-block', 'href', 'src',
  'alt', 'colspan', 'rowspan', 'aria-label', 'title',
]);

export function escapeHtmlText(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function unescapeBasicEntities(raw: string): string {
  return raw
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&');
}

function isSafeHref(raw: string): boolean {
  const val = raw.trim();
  if (!val) return false;
  if (val.startsWith('#')) return true;
  return /^(?:https?:|mailto:|tel:)/i.test(val);
}

function isSafeImgSrc(raw: string): boolean {
  const val = raw.trim();
  return (
    /^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(val) ||
    /^\/api\/assets\/avatar(?:\?[a-zA-Z0-9_=&%-]+)?$/.test(val)
  );
}

function parseAttributes(rawAttrText: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRe = /([a-zA-Z][a-zA-Z0-9:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = attrRe.exec(rawAttrText)) !== null) {
    const name = match[1]!.toLowerCase();
    if (!ALLOWED_ATTRS.has(name) || name.startsWith('on')) continue;
    const val = unescapeBasicEntities(match[2] ?? match[3] ?? match[4] ?? '');
    if (name === 'href' && !isSafeHref(val)) continue;
    if (name === 'src' && !isSafeImgSrc(val)) continue;
    if ((name === 'colspan' || name === 'rowspan') && !/^\d{1,2}$/.test(val)) continue;
    attrs[name] = val;
  }
  if (attrs.href && /^https?:/i.test(attrs.href)) {
    attrs.rel = 'noopener noreferrer';
  }
  return attrs;
}

/** Parses arbitrary HTML into a strictly allowlisted SafeHtmlNode AST (never evals/DOMs). */
export function parseAndSanitizeHtml(rawHtml: string): SafeHtmlNode[] {
  const root: SafeElementNode = { kind: 'element', tag: 'div', attrs: {}, children: [] };
  const stack: SafeElementNode[] = [root];
  const html = rawHtml.replace(/<!--[\s\S]*?-->/g, '').slice(0, 65536);

  let pos = 0;
  while (pos < html.length) {
    const lt = html.indexOf('<', pos);
    if (lt < 0) {
      const tail = html.slice(pos);
      if (tail) stack[stack.length - 1]!.children.push({ kind: 'text', text: unescapeBasicEntities(tail) });
      break;
    }
    if (lt > pos) {
      stack[stack.length - 1]!.children.push({
        kind: 'text',
        text: unescapeBasicEntities(html.slice(pos, lt)),
      });
    }

    const gt = html.indexOf('>', lt + 1);
    if (gt < 0) break;
    const rawTag = html.slice(lt + 1, gt).trim();
    pos = gt + 1;

    if (!rawTag || rawTag.startsWith('!')) continue;
    if (rawTag.startsWith('/')) {
      const closeName = rawTag.slice(1).trim().toLowerCase().split(/\s+/)[0] ?? '';
      for (let idx = stack.length - 1; idx >= 1; idx--) {
        if (stack[idx]!.tag === closeName) {
          stack.length = idx;
          break;
        }
      }
      continue;
    }

    const selfClosing = rawTag.endsWith('/');
    const body = selfClosing ? rawTag.slice(0, -1).trim() : rawTag;
    const spaceIdx = body.search(/\s/);
    const tagName = (spaceIdx < 0 ? body : body.slice(0, spaceIdx)).toLowerCase();

    if (STRIP_WITH_CONTENT_TAGS.has(tagName) && !selfClosing) {
      const closeRe = new RegExp(`</${tagName}\\s*>`, 'i');
      const rest = html.slice(pos);
      const closeMatch = closeRe.exec(rest);
      pos = closeMatch ? pos + closeMatch.index + closeMatch[0].length : html.length;
      continue;
    }

    if (!ALLOWED_TAGS.has(tagName)) continue;

    const attrText = spaceIdx < 0 ? '' : body.slice(spaceIdx + 1);
    const node: SafeElementNode = {
      kind: 'element',
      tag: tagName,
      attrs: parseAttributes(attrText),
      children: [],
    };
    stack[stack.length - 1]!.children.push(node);
    if (!selfClosing && !VOID_TAGS.has(tagName)) {
      stack.push(node);
    }
  }

  return root.children;
}

/** Serializes already-sanitized AST nodes back to safe static HTML string. */
export function serializeSafeAstToHtml(nodes: SafeHtmlNode[]): string {
  return nodes
    .map((node) => {
      if (node.kind === 'text') return escapeHtmlText(node.text);
      const attrParts = Object.entries(node.attrs).map(
        ([k, v]) => `${k}="${escapeHtmlText(v)}"`,
      );
      const open = attrParts.length > 0 ? `<${node.tag} ${attrParts.join(' ')}>` : `<${node.tag}>`;
      if (VOID_TAGS.has(node.tag)) return open;
      return `${open}${serializeSafeAstToHtml(node.children)}</${node.tag}>`;
    })
    .join('');
}
