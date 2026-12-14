import * as React from 'react';
import { useLocation, useNavigate } from 'react-router';
import { cn } from '@/lib/cn';
import { useAuth } from '@/contexts/auth-context';
import { useI18n } from '@/lib/i18n';
import { AppShellDesktopRail } from './app-shell-desktop-rail';
import { AppShellDialogs } from './app-shell-dialogs';
import { AppShellMobileBottomNav, AppShellMobileHeader } from './app-shell-mobile-bars';
import { AppShellMobileDrawer } from './app-shell-mobile-drawer';
import {
  buildDefaultStudioNavItems,
  groupStudioNavSections,
  resolveShellIdentity,
} from './app-shell-nav-utils';
import type { AppShellProps, StudioNavItem } from './app-shell-types';
import { useAppShellAi } from './use-app-shell-ai';
import { useAppShellDrawer } from './use-app-shell-drawer';
import { useProfileManager } from './use-profile-manager';

export type { AppShellProps, StudioNavItem };

export function AppShell({
  user,
  children,
  navItems,
  onLogout,
  pageTitle,
  headerActions,
}: AppShellProps) {
  const { pathname } = useLocation();
  const isFullBleed = pathname.startsWith('/editor/');
  const navigate = useNavigate();
  const { logout, authMode, isDemo } = useAuth();
  const isLocalMode = authMode === 'local';
  const { messages, t } = useI18n();
  const [loggingOut, setLoggingOut] = React.useState(false);
  const { drawerOpen, setDrawerOpen, drawerRef } = useAppShellDrawer(pathname);
  const profileManager = useProfileManager(Boolean(user));
  const { aiBrainOpen, setAiBrainOpen, setAiSettings, activeAiEngine } = useAppShellAi(user);

  const resolvedNavItems = React.useMemo<StudioNavItem[]>(
    () => navItems ?? buildDefaultStudioNavItems(messages),
    [navItems, messages],
  );
  const groupedNavSections = React.useMemo(
    () => groupStudioNavSections(resolvedNavItems),
    [resolvedNavItems],
  );

  const handleLogout = async () => {
    const canLogout = !isLocalMode || isDemo;
    if (!canLogout || loggingOut) return;
    setLoggingOut(true);
    try {
      if (onLogout) {
        await onLogout();
      } else {
        await logout();
        setDrawerOpen(false);
        if (!isLocalMode) navigate('/login');
      }
    } finally {
      setLoggingOut(false);
    }
  };

  const mobileQuickItems = resolvedNavItems.filter((item) => item.mobileQuick).slice(0, 4);
  const activeProfileName =
    profileManager.activeProfile?.fullName.trim() ||
    profileManager.activeProfile?.label.trim() ||
    '';
  const identity = resolveShellIdentity({
    user,
    pathname,
    isLocalMode,
    isDemo,
    loggingOut,
    activeProfileName,
    messages,
    t,
  });

  return (
    <div className="h-dvh flex flex-col lg:flex-row overflow-hidden bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <a href="#atelier-main" className="skip-link">
        {messages.common.skipToContent}
      </a>

      {!isFullBleed && (
        <>
          <AppShellDesktopRail
            user={user}
            isLocalMode={isLocalMode}
            isDemo={isDemo}
            pathname={pathname}
            groupedNavSections={groupedNavSections}
            activeAiEngine={activeAiEngine}
            onOpenAiBrain={() => setAiBrainOpen(true)}
            profileManager={profileManager}
            identity={identity}
            loggingOut={loggingOut}
            onLogout={handleLogout}
          />

          <AppShellMobileHeader
            drawerOpen={drawerOpen}
            onOpenDrawer={() => setDrawerOpen(true)}
            pageTitle={pageTitle}
            user={user}
            activeAiEngine={activeAiEngine}
            onOpenAiBrain={() => setAiBrainOpen(true)}
          />

          <AppShellMobileDrawer
            open={drawerOpen}
            drawerRef={drawerRef}
            onClose={() => setDrawerOpen(false)}
            user={user}
            isDemo={isDemo}
            pathname={pathname}
            groupedNavSections={groupedNavSections}
            profileManager={profileManager}
            identity={identity}
            loggingOut={loggingOut}
            onLogout={handleLogout}
          />
        </>
      )}

      <main
        id="atelier-main"
        tabIndex={-1}
        className={cn(
          'flex-1 min-w-0 focus:outline-none',
          isFullBleed ? 'min-h-0 flex flex-col overflow-hidden' : 'overflow-y-auto',
        )}
      >
        {isFullBleed ? (
          children
        ) : (
          <>
            {(pageTitle || headerActions) && (
              <div className="no-print hidden lg:flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] bg-[var(--bg-tray)]/75 px-5 py-3">
                <h1 className="font-display text-[21px] font-semibold tracking-tight text-[var(--ink-primary)]">
                  {pageTitle}
                </h1>
                {headerActions && (
                  <div className="flex items-center gap-2 shrink-0">{headerActions}</div>
                )}
              </div>
            )}
            {headerActions && (
              <div className="no-print flex lg:hidden flex-wrap items-center justify-end gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-tray)]/75 px-3 py-2">
                {headerActions}
              </div>
            )}
            <div className="p-3 sm:p-4 lg:p-5">{children}</div>
          </>
        )}
      </main>

      {!isFullBleed && (
        <AppShellMobileBottomNav items={mobileQuickItems} pathname={pathname} />
      )}

      {user && (
        <AppShellDialogs
          aiBrainOpen={aiBrainOpen}
          onCloseAiBrain={() => setAiBrainOpen(false)}
          onSettingsUpdated={(next) => setAiSettings(next)}
          profileManager={profileManager}
        />
      )}
    </div>
  );
}
