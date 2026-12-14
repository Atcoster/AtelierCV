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
  value?: number | string;
  payload?: {
    displayLabel?: string;
    title?: string;
    shortDate?: string;
  };
}

interface DashboardChartTooltipProps {
  active?: boolean;
  payload?: ChartTooltipPayloadItem[];
  label?: string;
  suffix?: string;
}

/** Accessible hover tooltip styled cleanly with AtelierCV surface and hairline tokens. */
export function DashboardChartTooltip({
  active,
  payload,
  label,
  suffix = '',
}: DashboardChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]!;
  const title =
    item.payload?.displayLabel ??
    item.payload?.title ??
    item.payload?.shortDate ??
    label ??
    '';

  return (
    <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[12px] shadow-sm">
      {title && <p className="font-medium text-[var(--ink-secondary)] max-w-[190px] truncate">{title}</p>}
      <p className="font-mono font-semibold tabular-nums text-[var(--ink-primary)]">
        {item.value}
        {suffix}
      </p>
    </div>
  );
}
