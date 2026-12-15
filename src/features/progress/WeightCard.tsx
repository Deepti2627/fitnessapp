import { Plus, Scale, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { EmptyState } from '@/components/ui/Feedback';
import { Modal } from '@/components/ui/Modal';
import { toast } from '@/components/ui/Toast';
import { CHART, ChartTooltip, axisProps } from '@/components/charts/chartTheme';
import { useAppStore } from '@/store/useAppStore';
import { formatDay, formatShort } from '@/lib/date';
import { useToday } from '@/hooks/useToday';
import type { DateRange } from './range';

export function WeightCard({ range }: { range: DateRange }) {
  const today = useToday();
  const weights = useAppStore((s) => s.weights);
  const target = useAppStore((s) => s.profile?.targetWeightKg);
  const logWeight = useAppStore((s) => s.logWeight);
  const removeWeight = useAppStore((s) => s.removeWeight);
  const [open, setOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [value, setValue] = useState('');
  const [date, setDate] = useState(today);
  const [error, setError] = useState('');

  const data = useMemo(() => weights.filter((w) => w.date >= range.from && w.date <= range.to).map((w) => ({ ...w, label: formatShort(w.date) })), [weights, range]);
  const first = data[0]?.weightKg;
  const last = data[data.length - 1]?.weightKg;
  const change = first !== undefined && last !== undefined ? Math.round((last - first) * 10) / 10 : 0;
  const values = data.map((d) => d.weightKg).concat(target ? [target] : []);
  const domain: [number, number] = values.length ? [Math.floor(Math.min(...values) - 1), Math.ceil(Math.max(...values) + 1)] : [0, 100];

  const submit = () => {
    const n = Number(value);
    if (!value.trim() || !(n >= 30 && n <= 300)) return setError('Enter a weight between 30 and 300 kg.');
    if (!date || date > today) return setError('Choose a date that is not in the future.');
    logWeight(date, Math.round(n * 10) / 10);
    toast(`Weight logged: ${n} kg`);
    setOpen(false); setValue(''); setError('');
  };

  return (
    <Card>
      <CardHeader icon={<Scale className="h-4 w-4" />} title="Weight" subtitle={data.length ? `${change > 0 ? '+' : ''}${change} kg in this range` : 'No entries in this range'}
        action={<div className="flex gap-2"><Button size="sm" variant="ghost" onClick={() => setHistoryOpen(true)}>History</Button><Button size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => { setDate(today); setOpen(true); }}>Log</Button></div>} />
      {data.length < 2 ? (
        <EmptyState icon={<Scale className="h-6 w-6" />} title="Not enough data yet" description="Log your weight on at least two days in this range to see a trend." className="h-56" />
      ) : (
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={CHART.grid} />
              <XAxis dataKey="label" {...axisProps} minTickGap={24} />
              <YAxis {...axisProps} width={44} domain={domain} unit="" />
              <Tooltip cursor={{ stroke: 'rgb(255 255 255 / 0.15)' }} content={<ChartTooltip unit=" kg" formatLabel={(_, p) => formatDay(String(p?.[0]?.payload?.date ?? ''))} />} />
              {target && <ReferenceLine y={target} stroke={CHART.blue} strokeDasharray="5 5" label={{ value: `Target ${target} kg`, fill: 'var(--color-fg-subtle)', fontSize: 10, position: 'insideBottomRight' }} />}
              <Line type="monotone" dataKey="weightKg" name="Weight" stroke={CHART.lime} strokeWidth={2} dot={data.length <= 31 ? { r: 3, fill: CHART.lime, strokeWidth: 0 } : false} activeDot={{ r: 5, stroke: 'var(--color-ink-850)', strokeWidth: 2 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Log weight" size="sm" footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={submit}>Save</Button></>}>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <Input autoFocus label="Weight" type="number" inputMode="decimal" step="0.1" suffix="kg" value={value} onChange={(e) => { setValue(e.target.value); setError(''); }} error={error} />
          <Input label="Date" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} hint="Logging the same date again replaces that entry." />
        </form>
      </Modal>
      <Modal open={historyOpen} onClose={() => setHistoryOpen(false)} title="Weight history" description={`${weights.length} entries`}>
        {weights.length === 0 ? <p className="text-sm text-fg-muted">No entries yet.</p> : (
          <ul className="divide-y divide-white/[0.05]">
            {[...weights].reverse().map((w) => (
              <li key={w.id} className="flex items-center justify-between py-2.5 text-sm">
                <span className="text-fg-muted">{formatDay(w.date)}</span>
                <span className="flex items-center gap-3"><span className="num font-semibold">{w.weightKg} kg</span>
                  <button onClick={() => removeWeight(w.id)} className="grid h-8 w-8 place-items-center rounded-lg text-fg-subtle hover:bg-danger/10 hover:text-danger" aria-label={`Delete weight entry for ${w.date}`}><Trash2 className="h-4 w-4" /></button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </Card>
  );
}
