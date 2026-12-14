import type * as React from 'react';
import { Link } from 'react-router';
import { X } from 'lucide-react';
import type { SafeUser } from '@/types';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { AtelierMark, isStudioNavActive } from './app-shell-nav-utils';
import type {
  GroupedNavSection,
  ProfileManagerState,
  ShellIdentityInfo,
} from './app-shell-types';
import { BottomProfileMenu } from './profile-switcher';

interface AppShellMobileDrawerProps {
  open: boolean;
  drawerRef: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
  user: SafeUser | null;
  isDemo: boolean;
  pathname: string;
  groupedNavSections: GroupedNavSection[];
  profileManager: ProfileManagerState;
  identity: ShellIdentityInfo;
  loggingOut: boolean;
  onLogout: () => void;
}

export function AppShellMobileDrawer({
  open,
  drawerRef,
  onClose,
  user,
  isDemo,
  pathname,
  groupedNavSections,
  profileManager,
  identity,
  loggingOut,
  onLogout,
}: AppShellMobileDrawerProps) {
  const { messages, t } = useI18n();
  if (!open) return null;

  return (
    <div className="no-print fixed inset-0 z-50 lg:hidden flex" role="presentation">
      <div
        className="fixed inset-0 bg-[var(--overlay-scrim)] backdrop-blur-sm"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label={messages.nav.mobileDrawerAria}
        tabIndex={-1}
        className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-[var(--border-strong)] bg-[var(--bg-tray)] shadow-[var(--shadow-elevated)] focus:outline-none"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="flex items-center gap-2.5">
            <AtelierMark size={28} />
            <span className="font-display text-[18px] font-semibold">
              {messages.common.brandName}
            </span>
          </div>
          <button
            type="button"
            aria-label={messages.common.closeNav}
            onClick={onClose}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--bg-tile)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav
          aria-label={messages.nav.mobileDrawerAria}
          className="flex-1 overflow-y-auto px-3 py-3 space-y-3"
        >
          {groupedNavSections.map((section, sectionIdx) => (
            <div
              key={section.groupKey ?? `mobile-group-${sectionIdx}`}
              className={cn(
                'space-y-1',
                sectionIdx > 0 && 'border-t border-[var(--border-hairline)]/65 pt-2.5',
              )}
            >
              {section.groupKey && (
                <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                  {t(section.groupKey)}
                </p>
              )}
              {section.items.map((item) => {
                const active = isStudioNavActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-3 min-h-[44px] text-[14px] font-medium',
                      'transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
                      active
                        ? 'bg-[var(--accent-tint)] text-[var(--accent-fg)] font-semibold'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-tile)] hover:text-[var(--ink-primary)]',
                    )}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {user && (
          <div className="border-t border-[var(--border-hairline)] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <BottomProfileMenu
              variant="mobile"
              profiles={profileManager.profiles}
              isLastProfile={profileManager.isLastProfile}
              switchingId={profileManager.switchingId}
              getProfileDisplayName={profileManager.getProfileDisplayName}
              onActivate={profileManager.handleActivate}
              onOpenNew={profileManager.openNewDialog}
              onRequestDelete={profileManager.setDeleteTarget}
              displayName={identity.displayName}
              initials={identity.initials}
              userIdentitySubtitle={identity.userIdentitySubtitle}
              isDemo={isDemo}
              showLocalIdentity={identity.showLocalIdentity}
              localBadgeLabel={identity.localBadgeLabel}
              localDescLabel={identity.localDescLabel}
              settingsActive={identity.settingsActive}
              showLogoutAction={identity.showLogoutAction}
              loggingOut={loggingOut}
              logoutLabel={identity.logoutLabel}
              onLogout={onLogout}
              onCloseDrawer={onClose}
            />
          </div>
        )}
      </div>
    </div>
  );
}
