import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

export function PaletteSwatchButton({
  title,
  ariaLabel,
  primary,
  accent,
  active,
  disabled,
  onClick,
}: {
  title: string;
  ariaLabel: string;
  primary: string;
  accent: string;
  active: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      data-touch-compact=""
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'relative inline-flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border',
        'transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:opacity-50',
        active
          ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--bg-tray)] border-black/30 scale-105'
          : 'border-black/20 hover:scale-105',
      )}
    >
      <span aria-hidden="true" className="h-full w-1/2" style={{ backgroundColor: primary }} />
      <span aria-hidden="true" className="h-full w-1/2" style={{ backgroundColor: accent }} />
      {active && (
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center bg-black/25"
        >
          <Check className="h-3.5 w-3.5 text-white" />
        </span>
      )}
    </button>
  );
}

export function ColorPickerTile({
  id,
  label,
  ariaLabel,
  value,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  ariaLabel: string;
  value: string;
  disabled: boolean;
  onChange: (hex: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-2 py-1.5">
      <div className="min-w-0">
        <label
          htmlFor={id}
          className="block text-[11px] font-medium text-[var(--ink-secondary)] leading-tight"
        >
          {label}
        </label>
        <span className="block font-mono text-[11px] uppercase text-[var(--ink-muted)] tabular-nums">
          {value}
        </span>
      </div>
      <input
        id={id}
        type="color"
        disabled={disabled}
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-7 w-7 shrink-0 cursor-pointer rounded border border-[var(--border-strong)] bg-transparent p-0"
      />
    </div>
  );
}
