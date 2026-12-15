import { Droplet, Minus, Plus } from 'lucide-react';
import { motion } from 'framer-motion';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/cn';

const GLASS = 250;

export function WaterCard({ date }: { date: string }) {
  const water = useAppStore((s) => s.activity[date]?.waterMl ?? 0);
  const goal = useAppStore((s) => s.goals.waterMl);
  const addWater = useAppStore((s) => s.addWater);
  const glasses = Math.max(1, Math.round(goal / GLASS));
  const filled = Math.floor(water / GLASS);

  return (
    <Card>
      <CardHeader icon={<Droplet className="h-4 w-4" />} title="Water intake" subtitle={`Goal ${(goal / 1000).toFixed(2)} L · ${glasses} glasses`} />
      <p className="num text-4xl font-bold">{(water / 1000).toFixed(2)}<span className="ml-1 text-base font-medium text-fg-subtle">L</span></p>
      <div className="my-4 grid grid-cols-8 gap-1.5" aria-label={`${filled} of ${glasses} glasses`}>
        {Array.from({ length: Math.max(glasses, filled) }, (_, i) => (
          <button key={i} onClick={() => addWater(date, (i + 1) * GLASS - water)} aria-label={`Set water to ${((i + 1) * GLASS) / 1000} L`}
            className={cn('relative h-10 overflow-hidden rounded-md border transition', i < filled ? 'border-series-aqua/50' : 'border-white/10 hover:border-white/25')}>
            {i < filled && <motion.span initial={{ height: 0 }} animate={{ height: '100%' }} transition={{ delay: i * 0.03 }} className="absolute inset-x-0 bottom-0 bg-series-aqua/70" />}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <Button variant="secondary" size="icon" onClick={() => addWater(date, -GLASS)} disabled={water <= 0} aria-label="Remove a glass"><Minus className="h-4 w-4" /></Button>
        <Button variant="secondary" className="flex-1" icon={<Plus className="h-4 w-4" />} onClick={() => addWater(date, GLASS)}>250 ml</Button>
        <Button variant="secondary" className="flex-1" icon={<Plus className="h-4 w-4" />} onClick={() => addWater(date, 500)}>500 ml</Button>
      </div>
    </Card>
  );
}
