import * as React from 'react';
import { isTopModalLayer, registerModalLayer, trapFocusOnTab } from '@/components/ui/focus-trap';

export function useAppShellDrawer(pathname: string) {
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const drawerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!drawerOpen) return;
    const layerId = Symbol('mobile-drawer');
    const unregisterLayer = registerModalLayer(layerId);
    const prevFocused = document.activeElement as HTMLElement | null;
    drawerRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (!isTopModalLayer(layerId)) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        setDrawerOpen(false);
        return;
      }
      trapFocusOnTab(drawerRef.current, event);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unregisterLayer();
      window.removeEventListener('keydown', onKeyDown);
      prevFocused?.focus?.();
    };
  }, [drawerOpen]);

  return { drawerOpen, setDrawerOpen, drawerRef };
}
