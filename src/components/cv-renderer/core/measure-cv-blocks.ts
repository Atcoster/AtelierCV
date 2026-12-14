import type { MeasuredBlockRect, PageSlice } from '../pagination-utils';

const HEADING_SELECTOR = 'h1, h2, h3, h4';
const VISUAL_ATOM_SELECTOR = 'img, svg, hr, [data-cv-block]';

function isHiddenAncestor(el: Element | null, root: Element): boolean {
  let cur: Element | null = el;
  while (cur && cur !== root) {
    if (cur.getAttribute('aria-hidden') === 'true') return true;
    cur = cur.parentElement;
  }
  return false;
}

export function collectMeasuredBlocks(sheetEl: HTMLElement): MeasuredBlockRect[] {
  const rootRect = sheetEl.getBoundingClientRect();
  if (rootRect.height <= 0) return [];

  const blocks: MeasuredBlockRect[] = [];
  const seenKeys = new Set<string>();

  const pushRect = (top: number, bottom: number, isHeading: boolean) => {
    if (!Number.isFinite(top) || !Number.isFinite(bottom)) return;
    if (bottom - top <= 1 || bottom - top > 96) return;
    const key = `${Math.round(top)}:${Math.round(bottom)}:${isHeading ? 1 : 0}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    blocks.push({ top, bottom, isHeading });
  };

  // Measure individual rendered text lines across all columns so tall wrapper divs
  // never force giant 250px+ empty gaps at the bottom of a page.
  if (typeof document !== 'undefined' && typeof document.createTreeWalker === 'function') {
    const walker = document.createTreeWalker(sheetEl, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let currentNode = walker.nextNode();

    while (currentNode) {
      const parentEl = currentNode.parentElement;
      const tag = parentEl?.tagName ?? '';
      if (
        parentEl &&
        tag !== 'STYLE' &&
        tag !== 'SCRIPT' &&
        (currentNode.textContent ?? '').trim().length > 0 &&
        !isHiddenAncestor(parentEl, sheetEl)
      ) {
        const isHeading = Boolean(parentEl.closest(HEADING_SELECTOR));
        try {
          range.selectNodeContents(currentNode);
          const rects = range.getClientRects();
          for (let i = 0; i < rects.length; i += 1) {
            const rect = rects[i];
            if (!rect || rect.width <= 1 || rect.height <= 1 || rect.height > 60) continue;
            pushRect(rect.top - rootRect.top, rect.bottom - rootRect.top, isHeading);
          }
        } catch {
          // Ignore detached or unmeasurable range nodes
        }
      }
      currentNode = walker.nextNode();
    }
  }

  // Record headings (with box padding/borders) and compact visual atoms as unbreakable leaves.
  sheetEl.querySelectorAll(HEADING_SELECTOR).forEach((el) => {
    if (isHiddenAncestor(el, sheetEl)) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 1 || rect.height <= 1) return;
    pushRect(rect.top - rootRect.top, rect.bottom - rootRect.top, true);
  });

  sheetEl.querySelectorAll(VISUAL_ATOM_SELECTOR).forEach((el) => {
    if (isHiddenAncestor(el, sheetEl)) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 1 || rect.height <= 1 || rect.height > 64) return;
    pushRect(rect.top - rootRect.top, rect.bottom - rootRect.top, false);
  });

  return blocks;
}

export function slicesEqual(a: PageSlice[], b: PageSlice[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (
      a[i]!.pageNumber !== b[i]!.pageNumber ||
      a[i]!.startY !== b[i]!.startY ||
      a[i]!.endY !== b[i]!.endY
    ) {
      return false;
    }
  }
  return true;
}
