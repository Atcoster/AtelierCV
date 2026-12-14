import { Link } from 'react-router';
import { Cpu, Menu } from 'lucide-react';
import type { SafeUser } from '@/types';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import type { ActiveAiEngineSummary } from './ai-engine-utils';
import { AtelierMark, isStudioNavActive } from './app-shell-nav-utils';
import type { StudioNavItem } from './app-shell-types';
import { LanguageSwitcher } from './language-switcher';
import { ThemeToggle } from './theme-toggle';

interface AppShellMobileHeaderProps {
  drawerOpen: boolean;
  onOpenDrawer: () => void;
  pageTitle?: string;
  user: SafeUser | null;
  activeAiEngine: ActiveAiEngineSummary;
  onOpenAiBrain: () => void;
}

export function AppShellMobileHeader({
  drawerOpen,
  onOpenDrawer,
  pageTitle,
  user,
  activeAiEngine,
  onOpenAiBrain,
}: AppShellMobileHeaderProps) {
  const { messages, t } = useI18n();

  return (
    <header className="no-print lg:hidden shrink-0 flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-tray)] px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          aria-label={messages.common.openNav}
          aria-expanded={drawerOpen}
          onClick={onOpenDrawer}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--ink-primary)] hover:bg-[var(--bg-canvas)]"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <Link to="/dashboard" className="flex items-center gap-2 min-w-0">
          <AtelierMark size={28} />
          <span className="truncate font-display text-[18px] font-semibold text-[var(--ink-primary)]">
            {pageTitle || messages.common.brandName}
          </span>
        </Link>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {user && (
          <button
            type="button"
            onClick={onOpenAiBrain}
            data-touch-target="icon"
            aria-label={t('common.openAiBrainAria', { provider: activeAiEngine.fullLabel })}
            className={cn(
              'inline-flex h-11 min-w-[44px] sm:h-9 sm:min-w-[36px] items-center justify-center gap-1.5 rounded-lg border px-2 min-[420px]:px-2.5 text-[12px] font-semibold',
              'border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--ink-primary)]',
              'hover:border-[var(--border-strong)] hover:bg-[var(--bg-canvas)]',
              'transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
            )}
          >
            <span className="relative inline-flex items-center justify-center shrink-0">
              <Cpu className="h-4 w-4 text-[var(--accent-fg)]" aria-hidden="true" />
              <span
                aria-hidden="true"
                className={cn(
                  'absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full ring-2 ring-[var(--bg-tile)]',
                  activeAiEngine.isExternal
                    ? 'bg-[var(--semantic-success)]'
                    : 'bg-[var(--ink-muted)]',
                )}
              />
            </span>
            <span className="hidden min-[420px]:inline max-w-[92px] truncate">
              {t('common.aiPillPrefix', { provider: activeAiEngine.shortLabel })}
            </span>
          </button>
        )}
        <LanguageSwitcher compact />
        <ThemeToggle compact />
      </div>
    </header>
  );
}

interface AppShellMobileBottomNavProps {
  items: StudioNavItem[];
  pathname: string;
}

export function AppShellMobileBottomNav({ items, pathname }: AppShellMobileBottomNavProps) {
  const { messages } = useI18n();
  if (items.length === 0) return null;

  return (
    <nav
      aria-label={messages.nav.mobileQuickAria}
      className="no-print lg:hidden shrink-0 grid grid-cols-4 border-t border-[var(--border-hairline)] bg-[var(--bg-tray)] pb-[env(safe-area-inset-bottom)]"
    >
      {items.map((item) => {
        const active = isStudioNavActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            to={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center justify-center gap-1 min-h-[52px] px-1 text-[11px] font-medium',
              active ? 'text-[var(--accent-fg)] font-semibold' : 'text-[var(--ink-muted)]',
            )}
          >
            {item.icon}
            <span className="truncate max-w-full">
              {item.mobileLabel ?? item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
