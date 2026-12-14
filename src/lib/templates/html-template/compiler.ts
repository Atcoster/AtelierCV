import type { CareerProfile, CVDesignConfig } from '@/types';
import { escapeHtmlText, parseAndSanitizeHtml, type SafeHtmlNode } from './sanitizer';
import { buildTemplateViewModel } from './view-model';

export { buildTemplateViewModel };

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_EVAL_DEPTH = 6;

function lookupOwnPath(scopeStack: Record<string, unknown>[], pathExpr: string): unknown {
  const clean = pathExpr.trim();
  if (!clean) return '';
  if (clean === '.') return scopeStack[scopeStack.length - 1]?.['.'] ?? '';
  const parts = clean.split('.').map((p) => p.trim()).filter(Boolean);
  if (parts.some((p) => FORBIDDEN_KEYS.has(p))) return '';

  for (let s = scopeStack.length - 1; s >= 0; s--) {
    let cur: unknown = scopeStack[s];
    let found = true;
    for (const part of parts) {
      if (cur !== null && typeof cur === 'object' && Object.hasOwn(cur, part)) {
        cur = (cur as Record<string, unknown>)[part];
      } else {
        found = false;
        break;
      }
    }
    if (found) return cur;
  }
  return '';
}

function isTruthyValue(val: unknown): boolean {
  if (Array.isArray(val)) return val.length > 0;
  return Boolean(val);
}

function findMatchingTagClose(
  tpl: string,
  startIdx: number,
  tagName: 'if' | 'each',
): { inner: string; endIdx: number } | null {
  const openToken = `{{#${tagName} `;
  const closeToken = `{{/${tagName}}}`;
  let depth = 1;
  let pos = startIdx;

  while (pos < tpl.length) {
    const nextOpen = tpl.indexOf(openToken, pos);
    const nextClose = tpl.indexOf(closeToken, pos);
    if (nextClose < 0) return null;
    if (nextOpen >= 0 && nextOpen < nextClose) {
      depth++;
      pos = nextOpen + openToken.length;
    } else {
      depth--;
      if (depth === 0) {
        return {
          inner: tpl.slice(startIdx, nextClose),
          endIdx: nextClose + closeToken.length,
        };
      }
      pos = nextClose + closeToken.length;
    }
  }
  return null;
}

function renderTemplateString(
  tpl: string,
  scopeStack: Record<string, unknown>[],
  depth = 0,
): string {
  if (depth > MAX_EVAL_DEPTH) return '';
  let out = '';
  let i = 0;

  while (i < tpl.length) {
    const open = tpl.indexOf('{{', i);
    if (open < 0) {
      out += tpl.slice(i);
      break;
    }
    out += tpl.slice(i, open);
    const close = tpl.indexOf('}}', open + 2);
    if (close < 0) {
      out += tpl.slice(open);
      break;
    }

    const expr = tpl.slice(open + 2, close).trim();
    i = close + 2;

    if (expr.startsWith('#if ')) {
      const key = expr.slice(4).trim();
      const matched = findMatchingTagClose(tpl, i, 'if');
      if (!matched) continue;
      i = matched.endIdx;
      const val = lookupOwnPath(scopeStack, key);
      if (isTruthyValue(val)) {
        out += renderTemplateString(matched.inner, scopeStack, depth + 1);
      }
      continue;
    }

    if (expr.startsWith('#each ')) {
      const key = expr.slice(6).trim();
      const matched = findMatchingTagClose(tpl, i, 'each');
      if (!matched) continue;
      i = matched.endIdx;
      const list = lookupOwnPath(scopeStack, key);
      if (Array.isArray(list)) {
        for (const item of list.slice(0, 60)) {
          const itemScope: Record<string, unknown> =
            item !== null && typeof item === 'object'
              ? { ...(item as Record<string, unknown>), '.': item }
              : { '.': item };
          out += renderTemplateString(matched.inner, [...scopeStack, itemScope], depth + 1);
        }
      }
      continue;
    }

    const resolved = lookupOwnPath(scopeStack, expr);
    if (resolved === null || resolved === undefined) continue;
    if (typeof resolved === 'object') continue;
    out += escapeHtmlText(String(resolved));
  }

  return out;
}

/** Compiles a Mustache-subset custom HTML template into a strictly sanitized AST. */
export function compileCustomTemplateToAst(
  templateHtml: string,
  profile: CareerProfile,
  design: CVDesignConfig,
): SafeHtmlNode[] {
  const viewModel = buildTemplateViewModel(profile, design);
  const renderedHtml = renderTemplateString(templateHtml.slice(0, 49152), [viewModel]);
  return parseAndSanitizeHtml(renderedHtml);
}
