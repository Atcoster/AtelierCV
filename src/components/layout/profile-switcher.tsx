import * as React from 'react';
import { useLocation } from 'react-router';
import { ChevronDown } from 'lucide-react';
import type { ProfileSummary } from '@/types';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { Badge } from '@/components/ui/badge';
import { BottomProfilePopover } from './bottom-profile-popover';
export { ACTIVE_PROFILE_CHANGED_EVENT, notifyActiveProfileChanged } from './use-profile-manager';

export interface BottomProfileMenuProps {
  profiles: ProfileSummary[];
  isLastProfile: boolean;
  switchingId: string | null;
  getProfileDisplayName: (profile: ProfileSummary | null) => string;
  onActivate: (profile: ProfileSummary) => void | Promise<void>;
  onOpenNew: () => void;
  onRequestDelete: (profile: ProfileSummary) => void;
  displayName: string;
  initials: string;
  userIdentitySubtitle: string;
  isDemo: boolean;
  showLocalIdentity: boolean;
  localBadgeLabel: string;
  localDescLabel: string;
  settingsActive: boolean;
  showLogoutAction: boolean;
  loggingOut: boolean;
  logoutLabel: string;
  onLogout: () => void | Promise<void>;
  variant?: 'desktop' | 'mobile';
  onCloseDrawer?: () => void;
}

export function BottomProfileMenu(props: BottomProfileMenuProps) {
  const {
    displayName,
    initials,
    userIdentitySubtitle,
    isDemo,
    showLocalIdentity,
    settingsActive,
    variant = 'desktop',
    onCloseDrawer,
  } = props;
  const { pathname } = useLocation();
  const { t } = useI18n();
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const isMobile = variant === 'mobile';

  React.useEffect(() => {
    setOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && e.target instanceof Node && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);

  const closeMenuAndDrawer = React.useCallback(() => {
    setOpen(false);
    onCloseDrawer?.();
  }, [onCloseDrawer]);

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={t('common.switchPersonAria')}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'w-full flex items-center justify-between gap-2.5 rounded-xl border text-left transition-colors duration-150',
          'focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
          settingsActive
            ? 'border-[var(--accent)]/60 bg-[var(--accent-tint)]/45 hover:border-[var(--accent)]'
            : 'border-[var(--border-hairline)] bg-[var(--bg-tile)] hover:border-[var(--border-strong)]',
          isMobile ? 'min-h-[48px] px-3 py-2' : 'px-2.5 py-1.5',
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[12px] font-semibold text-[var(--accent-ink)]">
            {initials}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <p className="truncate text-[13px] font-semibold text-[var(--ink-primary)]">{displayName}</p>
              {isDemo && (
                <Badge tone="warning" className="shrink-0 rounded-md px-1.5 py-0 text-[11px] font-semibold leading-4">
                  {t('common.demoBadge')}
                </Badge>
              )}
            </div>
            <p className={cn('truncate text-[12px]', showLocalIdentity ? 'font-medium text-[var(--accent-fg)]' : 'text-[var(--ink-muted)]')}>
              {userIdentitySubtitle}
            </p>
          </div>
        </div>
        <ChevronDown
          className={cn('h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-150', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <BottomProfilePopover
          {...props}
          isMobile={isMobile}
          onCloseMenu={closeMenuAndDrawer}
        />
      )}
    </div>
  );
}
