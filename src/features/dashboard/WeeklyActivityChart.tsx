import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useShallow } from 'zustand/react/shallow';
import { BarChart3 } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Chip';
import { CHART, ChartTooltip, axisProps } from '@/components/charts/chartTheme';
import { useAppStore } from '@/store/useAppStore';
import { rangeStats } from '@/lib/stats';
import { formatDay, fromKey } from '@/lib/date';
import { useToday } from '@/hooks/useToday';

type Metric = 'caloriesBurned' | 'activeMinutes' | 'steps';
const META: Record<Metric, { label: string; unit: string; name: string }> = {
  caloriesBurned: { label: 'Calories', unit: ' kcal', name: 'Burned' },
  activeMinutes: { label: 'Minutes', unit: ' min', name: 'Active' },
  steps: { label: 'Steps', unit: '', name: 'Steps' },
};

export function WeeklyActivityChart() {
  const today = useToday();
  const [metric, setMetric] = useState<Metric>('caloriesBurned');
  const { sessions, activity, weightKg } = useAppStore(useShallow((s) => ({ sessions: s.sessions, activity: s.activity, weightKg: s.profile?.weightKg ?? 70 })));
  const data = useMemo(() => rangeStats(7, sessions, activity, weightKg, fromKey(today)).map((d) => ({
    ...d, day: fromKey(d.date).toLocaleDateString(undefined, { weekday: 'short' }), isToday: d.date === today,
  })), [sessions, activity, weightKg, today]);
  const total = data.reduce((s, d) => s + d[metric], 0);
  const avg = Math.round(total / data.length);

  return (
    <Card className="flex flex-col">
      <CardHeader icon={<BarChart3 className="h-4 w-4" />} title="Weekly activity" subtitle={`7-day average: ${avg.toLocaleString()}${META[metric].unit}`}
        action={<Segmented value={metric} onChange={setMetric} options={(Object.keys(META) as Metric[]).map((m) => ({ value: m, label: META[m].label }))} />} />
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, left: -18, bottom: 0 }} barCategoryGap="28%">
            <CartesianGrid vertical={false} stroke={CHART.grid} />
            <XAxis dataKey="day" {...axisProps} />
            <YAxis {...axisProps} width={48} tickFormatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}k` : String(v))} />
            <Tooltip cursor={{ fill: CHART.cursor }} content={<ChartTooltip unit={META[metric].unit} formatLabel={(_, p) => formatDay(String(p?.[0]?.payload?.date ?? ''))} />} />
            <Bar dataKey={metric} name={META[metric].name} fill={CHART.lime} radius={[4, 4, 0, 0]} maxBarSize={36} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
