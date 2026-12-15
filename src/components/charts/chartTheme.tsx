import type { ReactNode } from 'react';

export const CHART = {
  grid: 'var(--color-chart-grid)',
  axis: 'var(--color-fg-subtle)',
  lime: 'var(--color-chart-accent)',
  blue: 'var(--color-series-blue)',
  orange: 'var(--color-series-orange)',
  aqua: 'var(--color-series-aqua)',
  cursor: 'var(--color-chart-cursor)',
} as const;

export const axisProps = {
  stroke: CHART.axis,
  tick: { fill: CHART.axis, fontSize: 11 },
  tickLine: false,
  axisLine: false,
} as const;

interface TooltipPayload { name?: string; value?: number | string; color?: string; dataKey?: string | number; payload?: Record<string, unknown> }

/** Dark tooltip used by every chart: text stays in text colours; the swatch carries series identity. */
export function ChartTooltip({ active, payload, label, unit = '', formatLabel, formatValue }: {
  active?: boolean; payload?: TooltipPayload[]; label?: ReactNode; unit?: string;
  formatLabel?: (label: ReactNode, payload?: TooltipPayload[]) => ReactNode; formatValue?: (v: number) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-ink-750/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      <p className="mb-1 font-semibold text-fg">{formatLabel ? formatLabel(label, payload) : label}</p>
      {payload.map((p) => (
        <p key={String(p.dataKey)} className="flex items-center gap-2 text-fg-muted">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          {p.name}: <span className="num font-semibold text-fg">{typeof p.value === 'number' ? (formatValue ? formatValue(p.value) : p.value.toLocaleString()) : p.value}{unit}</span>
        </p>
      ))}
    </div>
  );
}
