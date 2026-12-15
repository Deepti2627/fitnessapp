import { Plus, Ruler, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { EmptyState } from '@/components/ui/Feedback';
import { Modal } from '@/components/ui/Modal';
import { toast } from '@/components/ui/Toast';
import { useAppStore } from '@/store/useAppStore';
import { formatShort } from '@/lib/date';
import { useToday } from '@/hooks/useToday';
import { cn } from '@/lib/cn';
import type { MeasurementEntry } from '@/types';

const FIELDS = [
  { key: 'chestCm', label: 'Chest' }, { key: 'waistCm', label: 'Waist' }, { key: 'hipsCm', label: 'Hips' },
  { key: 'armsCm', label: 'Arms' }, { key: 'thighsCm', label: 'Thighs' },
] as const;
type FieldKey = (typeof FIELDS)[number]['key'];

export function MeasurementsCard() {
  const today = useToday();
  const measurements = useAppStore((s) => s.measurements);
  const add = useAppStore((s) => s.addMeasurement);
  const remove = useAppStore((s) => s.removeMeasurement);
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(today);
  const [form, setForm] = useState<Record<FieldKey, string>>({ chestCm: '', waistCm: '', hipsCm: '', armsCm: '', thighsCm: '' });
  const [errors, setErrors] = useState<Partial<Record<FieldKey | 'form', string>>>({});

  const latest = measurements[measurements.length - 1];
  const first = measurements[0];

  const openForm = () => {
    setDate(today);
    setForm(Object.fromEntries(FIELDS.map((f) => [f.key, latest?.[f.key] ? String(latest[f.key]) : ''])) as Record<FieldKey, string>);
    setErrors({});
    setOpen(true);
  };
  const submit = () => {
    const errs: typeof errors = {};
    const entry: Omit<MeasurementEntry, 'id'> = { date };
    let any = false;
    for (const f of FIELDS) {
      const raw = form[f.key].trim();
      if (!raw) continue;
      const n = Number(raw);
      if (!(n >= 10 && n <= 250)) errs[f.key] = '10–250 cm';
      else { entry[f.key] = Math.round(n * 10) / 10; any = true; }
    }
    if (!any && !Object.keys(errs).length) errs.form = 'Enter at least one measurement.';
    if (!date || date > today) errs.form = 'Choose a date that is not in the future.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    add(entry);
    toast('Measurements saved');
    setOpen(false);
  };

  return (
    <Card>
      <CardHeader icon={<Ruler className="h-4 w-4" />} title="Body measurements" subtitle={latest ? `Last updated ${formatShort(latest.date)}` : 'Track changes beyond the scale'}
        action={<Button size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={openForm}>Add</Button>} />
      {!latest ? (
        <EmptyState icon={<Ruler className="h-6 w-6" />} title="No measurements yet" description="Measure chest, waist, hips, arms and thighs every few weeks." />
      ) : (
        <>
          <div className="grid grid-cols-5 gap-2">
            {FIELDS.map((f) => {
              const v = latest[f.key];
              const d = v !== undefined && first[f.key] !== undefined && first !== latest ? Math.round((v - first[f.key]!) * 10) / 10 : null;
              return (
                <div key={f.key} className="rounded-xl bg-white/[0.03] p-2.5 text-center">
                  <p className="text-[11px] text-fg-subtle">{f.label}</p>
                  <p className="num text-lg font-bold">{v ?? '—'}</p>
                  {d !== null && <p className={cn('num text-[10px] font-semibold', d < 0 ? 'text-accent-ink' : d > 0 ? 'text-orange-ink' : 'text-fg-subtle')}>{d > 0 ? '+' : ''}{d} cm</p>}
                </div>
              );
            })}
          </div>
          <div className="mt-4 max-h-52 overflow-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-[11px] uppercase tracking-wider text-fg-subtle"><th className="py-2 font-semibold">Date</th>{FIELDS.map((f) => <th key={f.key} className="py-2 text-right font-semibold">{f.label}</th>)}<th /></tr></thead>
              <tbody className="divide-y divide-white/[0.04]">
                {[...measurements].reverse().map((m) => (
                  <tr key={m.id}>
                    <td className="py-2 text-fg-muted">{formatShort(m.date)}</td>
                    {FIELDS.map((f) => <td key={f.key} className="num py-2 text-right">{m[f.key] ?? '—'}</td>)}
                    <td className="w-10 py-1 text-right"><button onClick={() => remove(m.id)} className="grid h-8 w-8 place-items-center rounded-lg text-fg-subtle hover:bg-danger/10 hover:text-danger" aria-label={`Delete measurements from ${m.date}`}><Trash2 className="h-3.5 w-3.5" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11px] text-fg-subtle">Change shown vs your first entry, in cm.</p>
        </>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Add measurements" description="All values in centimetres. Leave blank to skip."
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={submit}>Save</Button></>}>
        <form className="grid grid-cols-2 gap-3" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <Input label="Date" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} className="col-span-2" />
          {FIELDS.map((f) => (
            <Input key={f.key} label={f.label} type="number" step="0.1" suffix="cm" value={form[f.key]} error={errors[f.key]}
              onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value }))} />
          ))}
          {errors.form && <p className="col-span-2 text-sm text-danger" role="alert">{errors.form}</p>}
        </form>
      </Modal>
    </Card>
  );
}
