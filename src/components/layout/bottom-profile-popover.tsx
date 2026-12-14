import { Link } from 'react-router';
import { Check, LogOut, Settings, Trash2, UserPlus, Users } from 'lucide-react';
import type { ProfileSummary } from '@/types';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';

export interface BottomProfilePopoverProps {
  profiles: ProfileSummary[];
  isLastProfile: boolean;
  switchingId: string | null;
  getProfileDisplayName: (profile: ProfileSummary | null) => string;
  onActivate: (profile: ProfileSummary) => void | Promise<void>;
  onOpenNew: () => void;
  onRequestDelete: (profile: ProfileSummary) => void;
  showLocalIdentity: boolean;
  localBadgeLabel: string;
  localDescLabel: string;
  settingsActive: boolean;
  showLogoutAction: boolean;
  loggingOut: boolean;
  logoutLabel: string;
  onLogout: () => void | Promise<void>;
  isMobile: boolean;
  onCloseMenu: () => void;
}

export function BottomProfilePopover({
  profiles,
  isLastProfile,
  switchingId,
  getProfileDisplayName,
  onActivate,
  onOpenNew,
  onRequestDelete,
  showLocalIdentity,
  localBadgeLabel,
  localDescLabel,
  settingsActive,
  showLogoutAction,
  loggingOut,
  logoutLabel,
  onLogout,
  isMobile,
  onCloseMenu,
}: BottomProfilePopoverProps) {
  const { messages, t } = useI18n();

  return (
    <div
      role="menu"
      aria-label={t('common.activePersonLabel')}
      className={cn(
        'absolute bottom-full left-0 mb-2 z-50 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-1.5 shadow-[var(--shadow-elevated)]',
        isMobile ? 'right-0' : 'w-64',
      )}
    >
      <div className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
        <Users className="h-3.5 w-3.5 shrink-0 text-[var(--accent-fg)]" aria-hidden="true" />
        <span className="tabular-nums">{t('common.profilesSectionLabel', { count: profiles.length })}</span>
      </div>

      <div className="max-h-52 overflow-y-auto space-y-0.5">
        {profiles.map((item) => {
          const name = getProfileDisplayName(item);
          const deleteAria = isLastProfile
            ? t('common.clearProfileAria', { name })
            : t('common.deleteProfileAria', { name });
          return (
            <div
              key={item.id}
              className={cn(
                'flex items-center gap-1 rounded-lg transition-colors duration-150',
                item.isActive ? 'bg-[var(--accent-tint)] text-[var(--accent-fg)]' : 'text-[var(--ink-primary)] hover:bg-[var(--bg-tray)]',
              )}
            >
              <button
                type="button"
                role="menuitem"
                disabled={Boolean(switchingId)}
                onClick={() => {
                  onCloseMenu();
                  void onActivate(item);
                }}
                className={cn(
                  'min-w-0 flex-1 flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
                  isMobile ? 'min-h-[44px]' : 'min-h-[36px]',
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold">{name}</span>
                  {item.headline.trim() && (
                    <span className="block truncate text-[11.5px] text-[var(--ink-muted)]">{item.headline}</span>
                  )}
                </span>
                <span className="flex items-center gap-1 shrink-0">
                  <span className="rounded border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-1.5 py-0.5 font-mono-tabular text-[11px] font-medium text-[var(--ink-secondary)] tabular-nums">
                    {item.completenessScore}%
                  </span>
                  {item.isActive && <Check className="h-3.5 w-3.5 text-[var(--semantic-success)]" aria-hidden="true" />}
                </span>
              </button>
              <button
                type="button"
                aria-label={deleteAria}
                title={isLastProfile ? t('common.clearProfileBtn') : t('common.deleteProfileBtn')}
                onClick={() => {
                  onCloseMenu();
                  onRequestDelete(item);
                }}
                className={cn(
                  'shrink-0 inline-flex items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors duration-150',
                  'hover:text-[var(--semantic-danger)] hover:bg-[var(--semantic-danger-bg)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
                  isMobile ? 'h-11 w-11' : 'h-8 w-8 mr-0.5',
                )}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onCloseMenu();
          onOpenNew();
        }}
        className={cn(
          'mt-1 w-full flex items-center gap-2 rounded-lg px-2.5 text-[13px] font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-tint)] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
          isMobile ? 'min-h-[44px]' : 'min-h-[34px]',
        )}
      >
        <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{t('common.newPersonBtn')}</span>
      </button>

      <div className="mt-1 border-t border-[var(--border-hairline)] pt-1 space-y-0.5">
        {showLocalIdentity && (
          <div className="mb-1 border-b border-[var(--border-hairline)] px-2.5 py-1.5">
            <span className="inline-flex items-center rounded-md border border-[var(--accent)]/25 bg-[var(--accent-tint)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-fg)]">
              {localBadgeLabel}
            </span>
            <p className="mt-1 text-[11.5px] leading-snug text-[var(--ink-muted)]">{localDescLabel}</p>
          </div>
        )}
        <Link
          role="menuitem"
          to="/settings"
          aria-current={settingsActive ? 'page' : undefined}
          onClick={onCloseMenu}
          className={cn(
            'flex items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
            isMobile ? 'min-h-[44px]' : 'min-h-[34px]',
            settingsActive ? 'bg-[var(--accent-tint)] text-[var(--accent-fg)] font-semibold' : 'text-[var(--ink-primary)] hover:bg-[var(--bg-tray)]',
          )}
        >
          <Settings className={cn('h-4 w-4 shrink-0', settingsActive ? 'text-[var(--accent-fg)]' : 'text-[var(--ink-muted)]')} aria-hidden="true" />
          <span>{messages.common.studioSettings}</span>
        </Link>
        {showLogoutAction && (
          <button
            role="menuitem"
            type="button"
            disabled={loggingOut}
            onClick={() => {
              onCloseMenu();
              void onLogout();
            }}
            className={cn(
              'w-full flex items-center gap-2.5 rounded-lg px-2.5 text-[13px] text-[var(--semantic-danger)] hover:bg-[var(--semantic-danger-bg)] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
              isMobile ? 'min-h-[44px]' : 'min-h-[34px]',
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{logoutLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
}
