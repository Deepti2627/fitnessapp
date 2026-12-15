import { Activity, CalendarRange, Clock, Flame, Footprints, Scale } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useShallow } from 'zustand/react/shallow';
import { PageHeader } from '@/components/ui/Feedback';
import { Card, CardHeader } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Chip';
import { CHART, ChartTooltip, axisProps } from '@/components/charts/chartTheme';
import { WeightCard } from '@/features/progress/WeightCard';
import { BmiCard } from '@/features/progress/BmiCard';
import { MeasurementsCard } from '@/features/progress/MeasurementsCard';
import { PersonalRecords, WorkoutHistory } from '@/features/progress/HistoryAndRecords';
import { type DateRange, type RangePreset, aggregate, bucketFor, presetRange, rangeKeys } from '@/features/progress/range';
import { useAppStore } from '@/store/useAppStore';
import { useToday } from '@/hooks/useToday';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { dayStats } from '@/lib/stats';
import { formatMinutes } from '@/lib/date';

function ActivityChart({ title, subtitle, data, dataKey, name, unit }: { title: string; subtitle: string; data: object[]; dataKey: string; name: string; unit: string }) {
  return (
    <Card>
      <CardHeader title={title} subtitle={subtitle} />
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, left: -14, bottom: 0 }} barCategoryGap="22%">
            <CartesianGrid vertical={false} stroke={CHART.grid} />
            <XAxis dataKey="label" {...axisProps} minTickGap={16} />
            <YAxis {...axisProps} width={44} allowDecimals={false} tickFormatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v))} />
            <Tooltip cursor={{ fill: CHART.cursor }} content={<ChartTooltip unit={unit} />} />
            <Bar dataKey={dataKey} name={name} fill={CHART.lime} radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

export default function Progress() {
  useDocumentTitle('Progress');
  const today = useToday();
  const [preset, setPreset] = useState<RangePreset>('30d');
  const [custom, setCustom] = useState<DateRange>(() => presetRange('30d', today));
  const range = preset === 'custom' ? custom : presetRange(preset, today);
  const customInvalid = preset === 'custom' && custom.from > custom.to;
  const { sessions, activity, weightKg, weights } = useAppStore(useShallow((s) => ({ sessions: s.sessions, activity: s.activity, weightKg: s.profile?.weightKg ?? 70, weights: s.weights })));

  const { days, buckets, bucket } = useMemo(() => {
    const keys = customInvalid ? [] : rangeKeys(range);
    const days = keys.map((k) => dayStats(k, sessions, activity, weightKg));
    const bucket = bucketFor(keys.length);
    return { days, buckets: aggregate(days, bucket), bucket };
  }, [range.from, range.to, customInvalid, sessions, activity, weightKg]); // eslint-disable-line react-hooks/exhaustive-deps

  const totals = days.reduce((a, d) => ({ workouts: a.workouts + d.workouts, minutes: a.minutes + d.activeMinutes, kcal: a.kcal + d.caloriesBurned, steps: a.steps + d.steps }), { workouts: 0, minutes: 0, kcal: 0, steps: 0 });
  const inRangeWeights = weights.filter((w) => w.date >= range.from && w.date <= range.to);
  const weightChange = inRangeWeights.length >= 2 ? Math.round((inRangeWeights[inRangeWeights.length - 1].weightKg - inRangeWeights[0].weightKg) * 10) / 10 : null;
  const per = bucket === 'day' ? 'per day' : bucket === 'week' ? 'per week' : 'per month';

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Analyse" title="Progress" description="See how far you've come. Pick a date range to explore your trends."
        actions={<Segmented value={preset} onChange={setPreset} options={[{ value: '7d', label: '7D' }, { value: '30d', label: '30D' }, { value: '90d', label: '90D' }, { value: '1y', label: '1Y' }, { value: 'custom', label: 'Custom' }]} />} />

      {preset === 'custom' && (
        <Card className="flex flex-wrap items-end gap-3 py-4">
          <CalendarRange className="mb-2.5 h-4 w-4 text-accent-ink" />
          <label className="flex flex-col gap-1 text-xs text-fg-muted">From<input type="date" className="field" value={custom.from} max={today} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} /></label>
          <label className="flex flex-col gap-1 text-xs text-fg-muted">To<input type="date" className="field" value={custom.to} max={today} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} /></label>
          {customInvalid && <p className="mb-2.5 text-sm text-danger" role="alert">"From" must be before "To".</p>}
        </Card>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          { icon: Activity, label: 'Workouts', value: totals.workouts.toLocaleString() },
          { icon: Clock, label: 'Active time', value: formatMinutes(totals.minutes * 60) },
          { icon: Flame, label: 'Calories burned', value: `${totals.kcal.toLocaleString()}` },
          { icon: Footprints, label: 'Avg. steps / day', value: days.length ? Math.round(totals.steps / days.length).toLocaleString() : '0' },
          { icon: Scale, label: 'Weight change', value: weightChange === null ? '—' : `${weightChange > 0 ? '+' : ''}${weightChange} kg` },
        ].map((s) => (
          <div key={s.label} className="card p-4 last:col-span-2 lg:last:col-span-1">
            <s.icon className="mb-3 h-4 w-4 text-accent-ink" />
            <p className="num text-2xl font-bold">{s.value}</p>
            <p className="text-xs text-fg-subtle">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <WeightCard range={range} />
        <BmiCard />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <ActivityChart title="Calories burned" subtitle={`Workouts + steps, ${per}`} data={buckets} dataKey="caloriesBurned" name="Burned" unit=" kcal" />
        <ActivityChart title="Workout frequency" subtitle={`Workouts completed ${per}`} data={buckets} dataKey="workouts" name="Workouts" unit="" />
        <ActivityChart title="Active minutes" subtitle={`Workout time ${per}`} data={buckets} dataKey="activeMinutes" name="Minutes" unit=" min" />
        <ActivityChart title="Steps" subtitle={bucket === 'day' ? 'Steps per day' : `Average steps per day, ${per.replace('per ', 'by ')}`} data={buckets} dataKey="steps" name="Steps" unit="" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <WorkoutHistory range={range} />
        <PersonalRecords />
      </div>
      <MeasurementsCard />
    </div>
  );
}
