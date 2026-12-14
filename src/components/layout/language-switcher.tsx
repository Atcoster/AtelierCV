import * as React from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { cn } from '@/lib/cn';
import {
  LOCALE_META,
  SUPPORTED_LOCALES,
  useI18n,
  type AppLocale,
} from '@/lib/i18n';

export interface LanguageSwitcherProps {
  className?: string;
  compact?: boolean;
  align?: 'left' | 'right';
}

export function LanguageSwitcher({
  className,
  compact = false,
  align = 'right',
}: LanguageSwitcherProps) {
  const { locale, setLocale, isUpdating, t } = useI18n();
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const buttonRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleSelect = async (nextLocale: AppLocale) => {
    setOpen(false);
    buttonRef.current?.focus();
    if (nextLocale !== locale) {
      await setLocale(nextLocale);
    }
  };

  const currentMeta = LOCALE_META[locale];

  return (
    <div ref={containerRef} className={cn('relative inline-block', className)}>
      <button
        ref={buttonRef}
        type="button"
        disabled={isUpdating}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t('common.switchLanguage')} (${currentMeta.nativeName})`}
        title={`${t('common.languageLabel')}: ${currentMeta.nativeName}`}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)]',
          'bg-[var(--bg-tile)] text-[var(--ink-secondary)] hover:bg-[var(--bg-canvas)] hover:text-[var(--ink-primary)]',
          'min-h-[44px] sm:min-h-[36px] transition-colors duration-150 disabled:opacity-60',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
          compact
            ? 'min-w-[44px] sm:min-w-[36px] px-2 text-[12px] font-semibold'
            : 'px-2.5 text-[13px] font-medium',
        )}
      >
        <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="font-mono-tabular tracking-[0.02em]">
          {currentMeta.code}
        </span>
        {!compact && (
          <ChevronDown
            className={cn(
              'h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] transition-transform duration-150',
              open && 'rotate-180',
            )}
            aria-hidden="true"
          />
        )}
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={t('common.languageLabel')}
          className={cn(
            'absolute z-50 mt-1.5 w-44 max-w-[calc(100vw-1rem)] rounded-xl border border-[var(--border-strong)]',
            'bg-[var(--bg-elevated)] p-1 shadow-[var(--shadow-elevated)]',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          {SUPPORTED_LOCALES.map((itemLocale) => {
            const meta = LOCALE_META[itemLocale];
            const selected = itemLocale === locale;
            return (
              <li key={itemLocale} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => handleSelect(itemLocale)}
                  className={cn(
                    'w-full flex items-center justify-between gap-2 rounded-lg px-2.5 min-h-[44px] sm:min-h-[36px] text-left text-[13px]',
                    'transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
                    selected
                      ? 'bg-[var(--accent-tint)] text-[var(--accent-fg)] font-semibold'
                      : 'text-[var(--ink-primary)] hover:bg-[var(--bg-tray)]',
                  )}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex w-6 shrink-0 items-center justify-center rounded border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-1 py-0.5 font-mono-tabular text-[11px] font-semibold text-[var(--ink-secondary)]">
                      {meta.code}
                    </span>
                    <span className="truncate">{meta.nativeName}</span>
                  </span>
                  {selected && (
                    <Check
                      className="h-3.5 w-3.5 shrink-0 text-[var(--accent-fg)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
