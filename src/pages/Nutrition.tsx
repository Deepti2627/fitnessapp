import { ChevronLeft, ChevronRight, Info, PieChart as PieIcon, UtensilsCrossed } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PageHeader } from '@/components/ui/Feedback';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ProgressBar, ProgressRing } from '@/components/ui/ProgressRing';
import { CHART, ChartTooltip, axisProps } from '@/components/charts/chartTheme';
import { AddFoodModal } from '@/features/nutrition/AddFoodModal';
import { MealSection } from '@/features/nutrition/MealSection';
import { WaterCard } from '@/features/nutrition/WaterCard';
import { MEALS } from '@/data/catalog';
import { useAppStore } from '@/store/useAppStore';
import { useDayNutrition } from '@/hooks/useFitnessData';
import { useToday } from '@/hooks/useToday';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { addDaysKey, formatDay, fromKey, lastNDays } from '@/lib/date';
import { sumMacros } from '@/lib/stats';
import type { MealType } from '@/types';

export default function Nutrition() {
  useDocumentTitle('Nutrition');
  const today = useToday();
  const [date, setDate] = useState(today);
  const [addFor, setAddFor] = useState<MealType | null>(null);
  const goals = useAppStore((s) => s.goals);
  const foodEntries = useAppStore((s) => s.foodEntries);
  const { entries, totals } = useDayNutrition(date);
  const remaining = goals.calorieIntake - Math.round(totals.calories);

  const macros = [
    { key: 'protein', label: 'Protein', value: totals.protein, goal: goals.proteinG, color: CHART.blue, kcal: totals.protein * 4 },
    { key: 'carbs', label: 'Carbs', value: totals.carbs, goal: goals.carbsG, color: CHART.orange, kcal: totals.carbs * 4 },
    { key: 'fat', label: 'Fat', value: totals.fat, goal: goals.fatG, color: CHART.aqua, kcal: totals.fat * 9 },
  ];
  const macroKcal = macros.reduce((s, m) => s + m.kcal, 0);

  const week = useMemo(() => lastNDays(7, fromKey(date)).map((d) => ({
    date: d, day: fromKey(d).toLocaleDateString(undefined, { weekday: 'short' }),
    calories: Math.round(sumMacros(foodEntries.filter((e) => e.date === d)).calories),
  })), [foodEntries, date]);

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Fuel" title="Nutrition" description="Log meals from the built-in food database and keep an eye on calories, macros and hydration."
        actions={
          <div className="flex items-center gap-1 rounded-xl border border-white/[0.07] bg-ink-900 p-1">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDate(addDaysKey(date, -1))} aria-label="Previous day"><ChevronLeft className="h-4 w-4" /></Button>
            <button onClick={() => setDate(today)} className="min-w-32 px-2 text-sm font-semibold">{date === today ? 'Today' : formatDay(date)}</button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDate(addDaysKey(date, 1))} disabled={date >= today} aria-label="Next day"><ChevronRight className="h-4 w-4" /></Button>
          </div>
        } />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card className="grid items-center gap-6 sm:grid-cols-[auto_1fr]">
          <div className="mx-auto">
            <ProgressRing value={totals.calories / goals.calorieIntake} size={180} stroke={14} color={remaining < 0 ? 'var(--color-warn)' : 'var(--color-lime-400)'} label="Calories consumed">
              <div>
                <p className="num text-4xl font-bold">{Math.abs(remaining).toLocaleString()}</p>
                <p className="text-xs text-fg-subtle">{remaining >= 0 ? 'kcal remaining' : 'kcal over goal'}</p>
              </div>
            </ProgressRing>
          </div>
          <div className="space-y-4">
            <div className="flex justify-between text-sm">
              <span className="text-fg-muted">Eaten <span className="num font-semibold text-fg">{Math.round(totals.calories).toLocaleString()}</span></span>
              <span className="text-fg-muted">Goal <span className="num font-semibold text-fg">{goals.calorieIntake.toLocaleString()}</span> kcal</span>
            </div>
            {macros.map((m) => (
              <div key={m.key}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: m.color }} />{m.label}</span>
                  <span className="num text-fg-muted"><span className="font-semibold text-fg">{Math.round(m.value)}</span> / {m.goal} g</span>
                </div>
                <ProgressBar value={m.value / m.goal} color={m.color} height={7} />
              </div>
            ))}
          </div>
        </Card>
        <WaterCard date={date} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          {MEALS.map((meal) => <MealSection key={meal} meal={meal} entries={entries.filter((e) => e.meal === meal)} onAdd={setAddFor} />)}
          <p className="flex items-start gap-2 px-1 text-xs text-fg-subtle"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Nutritional values in the food database are approximate per typical serving and vary by recipe and portion. Use them as a guide, not exact figures.</p>
        </div>
        <div className="space-y-5">
          <Card>
            <CardHeader icon={<PieIcon className="h-4 w-4" />} title="Macro breakdown" subtitle="Share of calories from each macro" />
            {macroKcal === 0 ? (
              <div className="grid h-48 place-items-center text-center text-sm text-fg-subtle"><div><UtensilsCrossed className="mx-auto mb-2 h-6 w-6" />Log food to see your breakdown</div></div>
            ) : (
              <div className="flex items-center gap-4">
                <div className="h-44 w-44 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={macros} dataKey="kcal" nameKey="label" innerRadius="62%" outerRadius="100%" paddingAngle={2} stroke="var(--color-ink-850)" strokeWidth={2}>
                        {macros.map((m) => <Cell key={m.key} fill={m.color} />)}
                      </Pie>
                      <Tooltip content={<ChartTooltip unit=" kcal" formatValue={(v) => String(Math.round(v))} formatLabel={(_, p) => String(p?.[0]?.name ?? '')} />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="flex-1 space-y-3 text-sm">
                  {macros.map((m) => (
                    <li key={m.key} className="flex items-center justify-between">
                      <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: m.color }} />{m.label}</span>
                      <span className="num font-semibold">{Math.round((m.kcal / macroKcal) * 100)}%</span>
                    </li>
                  ))}
                  <li className="num flex justify-between border-t border-white/[0.06] pt-2 text-xs text-fg-subtle"><span>Fibre</span><span>{totals.fiber.toFixed(1)} g</span></li>
                </ul>
              </div>
            )}
          </Card>
          <Card>
            <CardHeader title="Last 7 days" subtitle={`Calorie intake vs ${goals.calorieIntake.toLocaleString()} kcal goal`} />
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={week} margin={{ top: 8, right: 4, left: -14, bottom: 0 }} barCategoryGap="28%">
                  <CartesianGrid vertical={false} stroke={CHART.grid} />
                  <XAxis dataKey="day" {...axisProps} />
                  <YAxis {...axisProps} width={44} />
                  <Tooltip cursor={{ fill: CHART.cursor }} content={<ChartTooltip unit=" kcal" formatLabel={(_, p) => formatDay(String(p?.[0]?.payload?.date ?? ''))} />} />
                  <ReferenceLine y={goals.calorieIntake} stroke="var(--color-fg-subtle)" strokeDasharray="4 4" label={{ value: 'Goal', fill: 'var(--color-fg-subtle)', fontSize: 10, position: 'insideTopRight' }} />
                  <Bar dataKey="calories" name="Eaten" fill={CHART.lime} radius={[4, 4, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>

      <AddFoodModal open={addFor !== null} onClose={() => setAddFor(null)} date={date} meal={addFor ?? 'breakfast'} />
    </div>
  );
}
