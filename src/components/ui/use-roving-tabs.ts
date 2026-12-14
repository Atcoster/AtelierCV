import * as React from 'react';

const NAV_KEYS = new Set([
  'ArrowRight',
  'ArrowLeft',
  'ArrowDown',
  'ArrowUp',
  'Home',
  'End',
]);

/**
 * Provides WAI-ARIA roving tabindex keyboard navigation for custom `role="tablist"` bars.
 */
export function useRovingTabs() {
  return React.useCallback((e: React.KeyboardEvent<HTMLElement>) => {
    if (!NAV_KEYS.has(e.key)) return;

    const tabs = Array.from(
      e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]:not([disabled])'),
    );
    if (tabs.length === 0) return;

    const currentIndex = tabs.findIndex(
      (el) => el === document.activeElement || el.getAttribute('aria-selected') === 'true',
    );
    const startIndex = currentIndex >= 0 ? currentIndex : 0;

    let nextIndex = startIndex;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIndex = (startIndex + 1) % tabs.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIndex = (startIndex - 1 + tabs.length) % tabs.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = tabs.length - 1;
    }

    const nextTab = tabs[nextIndex];
    if (!nextTab) return;

    e.preventDefault();
    nextTab.focus();
    nextTab.click();
  }, []);
}
