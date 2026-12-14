import { Link } from 'react-router';
import { Cpu } from 'lucide-react';
import type { SafeUser } from '@/types';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import type { ActiveAiEngineSummary } from './ai-engine-utils';
import { AtelierMark, isStudioNavActive } from './app-shell-nav-utils';
import type {
  GroupedNavSection,
  ProfileManagerState,
  ShellIdentityInfo,
} from './app-shell-types';
import { LanguageSwitcher } from './language-switcher';
import { BottomProfileMenu } from './profile-switcher';
import { ThemeToggle } from './theme-toggle';

interface AppShellDesktopRailProps {
  user: SafeUser | null;
  isLocalMode: boolean;
  isDemo: boolean;
  pathname: string;
  groupedNavSections: GroupedNavSection[];
  activeAiEngine: ActiveAiEngineSummary;
  onOpenAiBrain: () => void;
  profileManager: ProfileManagerState;
  identity: ShellIdentityInfo;
  loggingOut: boolean;
  onLogout: () => void;
}

export function AppShellDesktopRail({
  user,
  isLocalMode,
  isDemo,
  pathname,
  groupedNavSections,
  activeAiEngine,
  onOpenAiBrain,
  profileManager,
  identity,
  loggingOut,
  onLogout,
}: AppShellDesktopRailProps) {
  const { messages, t } = useI18n();

  return (
    <aside className="no-print hidden lg:flex lg:w-56 lg:shrink-0 lg:flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-tray)]">
      <div className="border-b border-[var(--border-hairline)] px-3 py-2.5">
        <Link
          to="/dashboard"
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        >
          <AtelierMark size={32} />
          <div className="min-w-0">
            <span className="block font-display text-[19px] font-semibold leading-none tracking-tight text-[var(--ink-primary)]">
              {messages.common.brandName}
            </span>
            <span className="mt-1 block text-[12px] font-medium text-[var(--ink-muted)]">
              {messages.common.studioSubtitle}
            </span>
          </div>
        </Link>
        <div className="mt-2 flex min-h-8 items-center justify-between gap-2 border-t border-[var(--border-hairline)]/75 pt-2">
          <LanguageSwitcher align="left" className="[&>button]:sm:min-h-8! [&>button]:sm:h-8!" />
          <ThemeToggle compact className="sm:min-h-8! sm:h-8!" />
        </div>
        {user && (
          <div className="mt-2">
            <button
              type="button"
              onClick={onOpenAiBrain}
              aria-label={t('common.openAiBrainAria', { provider: activeAiEngine.fullLabel })}
              className={cn(
                'flex w-full h-8 items-center justify-between gap-2 rounded-lg border px-2.5 text-left',
                'border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--ink-primary)]',
                'hover:border-[var(--border-strong)] hover:bg-[var(--bg-canvas)]',
                'transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
              )}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-2 w-2 shrink-0 rounded-full',
                    activeAiEngine.isExternal
                      ? 'bg-[var(--semantic-success)]'
                      : 'bg-[var(--ink-muted)]',
                  )}
                />
                <Cpu className="h-3.5 w-3.5 shrink-0 text-[var(--accent-fg)]" aria-hidden="true" />
                <span className="truncate text-[12px] font-semibold">
                  {t('common.aiPillPrefix', { provider: activeAiEngine.shortLabel })}
                </span>
              </span>
              <span className="shrink-0 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                {activeAiEngine.aiApplyMode === 'autopilot'
                  ? messages.common.aiModeAuto
                  : messages.common.aiModePreview}
              </span>
            </button>
          </div>
        )}
      </div>

      <nav
        aria-label={messages.nav.primaryAria}
        className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-2"
      >
        {groupedNavSections.map((section, sectionIdx) => (
          <div
            key={section.groupKey ?? `desktop-group-${sectionIdx}`}
            className={cn(
              'space-y-1',
              sectionIdx > 0 && 'border-t border-[var(--border-hairline)]/65 pt-2',
            )}
          >
            {section.groupKey && (
              <p className="px-2.5 pb-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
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
                    'flex items-center gap-2.5 rounded-lg px-2.5 min-h-[38px] text-[13px] font-medium',
                    'transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
                    active
                      ? 'bg-[var(--accent-tint)] text-[var(--accent-fg)] border border-[var(--accent)]/25 font-semibold'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-tile)] hover:text-[var(--ink-primary)] border border-transparent',
                  )}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="border-t border-[var(--border-hairline)] p-2.5">
        {user ? (
          <BottomProfileMenu
            variant="desktop"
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
          />
        ) : !isLocalMode ? (
          <Link
            to="/login"
            className="flex items-center justify-center rounded-lg bg-[var(--accent)] px-4 min-h-[40px] text-[13.5px] font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
          >
            {messages.common.signInToStudio}
          </Link>
        ) : null}
      </div>
    </aside>
  );
}
