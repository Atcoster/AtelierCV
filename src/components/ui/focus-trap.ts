export const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const candidates = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return candidates.filter((el) => {
    if (el.getAttribute('aria-hidden') === 'true') return false;
    if (el.hasAttribute('disabled')) return false;
    if (el.offsetWidth === 0 && el.offsetHeight === 0 && el.getClientRects().length === 0) {
      return false;
    }
    return true;
  });
}

const modalLayerStack: symbol[] = [];

/**
 * Registers a modal/drawer layer on the stack so nested dialogs never fight over keyboard focus/Escape.
 */
export function registerModalLayer(layerId: symbol): () => void {
  const idx = modalLayerStack.indexOf(layerId);
  if (idx >= 0) modalLayerStack.splice(idx, 1);
  modalLayerStack.push(layerId);
  return () => {
    const removeIdx = modalLayerStack.indexOf(layerId);
    if (removeIdx >= 0) modalLayerStack.splice(removeIdx, 1);
  };
}

export function isTopModalLayer(layerId: symbol): boolean {
  return modalLayerStack[modalLayerStack.length - 1] === layerId;
}

/**
 * Traps Tab and Shift+Tab keyboard focus within the given modal/drawer container.
 */
export function trapFocusOnTab(container: HTMLElement | null, event: KeyboardEvent): void {
  if (event.key !== 'Tab' || !container) return;

  const focusables = getFocusableElements(container);
  if (focusables.length === 0) {
    event.preventDefault();
    container.focus();
    return;
  }

  const first = focusables[0]!;
  const last = focusables[focusables.length - 1]!;
  const active = document.activeElement as HTMLElement | null;

  if (event.shiftKey) {
    if (!active || active === first || !container.contains(active)) {
      event.preventDefault();
      last.focus();
    }
  } else if (!active || active === last || !container.contains(active)) {
    event.preventDefault();
    first.focus();
  }
}
