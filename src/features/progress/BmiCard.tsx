import { Calculator } from 'lucide-react';
import { useState } from 'react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Field';
import { Tag } from '@/components/ui/Chip';
import { bmi, bmiCategory } from '@/lib/fitness';
import { useAppStore } from '@/store/useAppStore';

const SCALE_MIN = 15;
const SCALE_MAX = 40;
const BANDS = [
  { to: 18.5, color: 'var(--color-series-blue)', label: 'Under' },
  { to: 25, color: 'var(--color-series-aqua)', label: 'Healthy' },
  { to: 30, color: 'var(--color-warn)', label: 'Over' },
  { to: SCALE_MAX, color: 'var(--color-danger)', label: 'Obese' },
];

export function BmiCard() {
  const profile = useAppStore((s) => s.profile!);
  const [height, setHeight] = useState(String(profile.heightCm));
  const [weight, setWeight] = useState(String(profile.weightKg));
  const h = Number(height);
  const w = Number(weight);
  const valid = h >= 100 && h <= 250 && w >= 30 && w <= 300;
  const value = valid ? bmi(w, h) : 0;
  const cat = bmiCategory(value);
  const pos = Math.min(100, Math.max(0, ((value - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100));
  const healthyMin = Math.round(18.5 * (h / 100) ** 2 * 10) / 10;
  const healthyMax = Math.round(24.9 * (h / 100) ** 2 * 10) / 10;

  return (
    <Card>
      <CardHeader icon={<Calculator className="h-4 w-4" />} title="BMI calculator" subtitle="Body mass index (WHO adult ranges)" />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Height" type="number" suffix="cm" value={height} onChange={(e) => setHeight(e.target.value)} error={height && !(h >= 100 && h <= 250) ? '100–250 cm' : undefined} />
        <Input label="Weight" type="number" step="0.1" suffix="kg" value={weight} onChange={(e) => setWeight(e.target.value)} error={weight && !(w >= 30 && w <= 300) ? '30–300 kg' : undefined} />
      </div>
      <div className="mt-5 flex items-end justify-between">
        <p className="num text-5xl font-bold">{valid ? value : '—'}</p>
        {valid && <Tag tone={cat.tone === 'good' ? 'lime' : cat.tone === 'warn' ? 'warn' : cat.tone === 'bad' ? 'danger' : 'blue'}>{cat.label}</Tag>}
      </div>
      <div className="relative mt-4">
        <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
          {BANDS.map((b, i) => {
            const from = i === 0 ? SCALE_MIN : BANDS[i - 1].to;
            return <div key={b.label} style={{ flex: b.to - from, background: b.color, opacity: 0.85 }} />;
          })}
        </div>
        {valid && <div className="absolute -top-1 h-[18px] w-1 -translate-x-1/2 rounded-full bg-fg transition-all" style={{ left: `${pos}%` }} aria-hidden />}
        <div className="num mt-1.5 flex justify-between text-[10px] text-fg-subtle"><span>15</span><span>18.5</span><span>25</span><span>30</span><span>40</span></div>
      </div>
      {valid && <p className="mt-3 text-xs text-fg-muted">Healthy weight range for {h} cm: <span className="num font-semibold text-fg">{healthyMin}–{healthyMax} kg</span>. BMI doesn't account for muscle mass.</p>}
    </Card>
  );
}
