import * as React from 'react';
import { cn } from '@/lib/cn';

export interface SliderProps {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  label?: string;
  unit?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

export function Slider({
  value,
  onChange,
  min,
  max,
  step = 1,
  label,
  unit = '',
  disabled = false,
  id,
  className,
}: SliderProps) {
  const generatedId = React.useId();
  const sliderId = id ?? generatedId;

  return (
    <div className={cn('flex flex-col gap-1.5 min-w-0', className)}>
      {label && (
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={sliderId}
            className="text-[13px] font-medium text-[var(--ink-primary)]"
          >
            {label}
          </label>
          <span className="tabular-nums text-[12px] font-medium text-[var(--ink-secondary)]">
            {value}
            {unit}
          </span>
        </div>
      )}
      <div className="flex min-h-[44px] sm:min-h-[32px] items-center">
        <input
          id={sliderId}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
          className={cn(
            'w-full h-2 rounded-full appearance-none cursor-pointer bg-[var(--border-hairline)] accent-[var(--accent)]',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
            'disabled:opacity-50 disabled:cursor-not-allowed',
          )}
        />
      </div>
    </div>
  );
}
