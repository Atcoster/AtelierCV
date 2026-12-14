import * as React from 'react';

/** Returns true when user OS prefers reduced motion so Recharts skips entrance animations. */
export function useReducedChartMotion(): boolean {
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  return reduced;
}

export interface ChartTooltipPayloadItem {
  name?: string | number;
  dataKey?: string | number;
  value?: number | string | ReadonlyArray<number | string>;
  color?: string;
  payload?: {
    displayLabel?: string;
    title?: string;
    shortDate?: string;
  };
}

interface DashboardChartTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<ChartTooltipPayloadItem>;
  label?: string | number;
  suffix?: string;
  hideKeys?: ReadonlyArray<string>;
}

/** Accessible hover tooltip supporting single and multi-series Recharts charts. */
export function DashboardChartTooltip({
  active,
  payload,
  label,
  suffix = '',
  hideKeys = [],
}: DashboardChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const first = payload[0];
  const title =
    first?.payload?.displayLabel ??
    first?.payload?.title ??
    first?.payload?.shortDate ??
    (label !== undefined ? String(label) : '');

  const rows = payload.filter((entry) => {
    const key = entry.dataKey !== undefined ? String(entry.dataKey) : '';
    return !hideKeys.includes(key) && entry.value !== undefined;
  });

  if (rows.length === 0) return null;

  return (
    <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-[12px] shadow-[var(--shadow-elevated)]">
      {title && (
        <p className="mb-1 max-w-[200px] truncate font-semibold text-[var(--ink-primary)]">
          {title}
        </p>
      )}
      <div className="space-y-0.5">
        {rows.map((entry, idx) => {
          const val = Array.isArray(entry.value) ? entry.value.join('–') : String(entry.value ?? '');
          const swatch = entry.color || 'var(--accent-fg)';
          const seriesName =
            rows.length > 1 && entry.name !== undefined ? String(entry.name) : null;
          return (
            <div
              key={`${String(entry.dataKey ?? idx)}-${idx}`}
              className="flex items-center justify-between gap-3"
            >
              <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)]">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: swatch }}
                  aria-hidden="true"
                />
                {seriesName && <span className="truncate max-w-[120px]">{seriesName}</span>}
              </span>
              <span className="font-mono font-semibold tabular-nums text-[var(--ink-primary)]">
                {val}
                {suffix}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
