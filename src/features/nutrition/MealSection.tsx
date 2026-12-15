import { Coffee, Cookie, Moon, Plus, Sun, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Stepper } from '@/components/ui/Feedback';
import { toast } from '@/components/ui/Toast';
import { MEALS, MEAL_LABELS, getFood } from '@/data/catalog';
import { entryMacros, sumMacros } from '@/lib/stats';
import { useAppStore } from '@/store/useAppStore';
import type { FoodEntry, MealType } from '@/types';

const MEAL_ICONS = { breakfast: Coffee, lunch: Sun, dinner: Moon, snacks: Cookie };

export function MealSection({ meal, entries, onAdd }: { meal: MealType; entries: FoodEntry[]; onAdd: (meal: MealType) => void }) {
  const updateFood = useAppStore((s) => s.updateFood);
  const removeFood = useAppStore((s) => s.removeFood);
  const totals = sumMacros(entries);
  const Icon = MEAL_ICONS[meal];

  const remove = (e: FoodEntry) => {
    removeFood(e.id);
    toast(`${getFood(e.foodId)?.name ?? 'Food'} removed`, 'info');
  };

  return (
    <Card className="p-0">
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.05] text-accent-ink"><Icon className="h-4 w-4" /></span>
          <div>
            <h3 className="font-display font-semibold">{MEAL_LABELS[meal]}</h3>
            <p className="num text-xs text-fg-subtle">{Math.round(totals.calories)} kcal · P {Math.round(totals.protein)}g · C {Math.round(totals.carbs)}g · F {Math.round(totals.fat)}g</p>
          </div>
        </div>
        <Button size="sm" variant="secondary" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => onAdd(meal)} aria-label={`Add food to ${MEAL_LABELS[meal]}`}>Add</Button>
      </div>
      {entries.length === 0 ? (
        <button onClick={() => onAdd(meal)} className="mx-5 mb-5 block w-[calc(100%-2.5rem)] rounded-xl border border-dashed border-white/10 py-4 text-sm text-fg-subtle transition hover:border-lime-400/40 hover:text-fg-muted">
          Nothing logged yet. Tap to add food.
        </button>
      ) : (
        <ul className="border-t border-white/[0.05]">
          <AnimatePresence initial={false}>
            {entries.map((e) => {
              const food = getFood(e.foodId);
              if (!food) return null;
              const m = entryMacros(e);
              return (
                <motion.li key={e.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/[0.04] px-5 py-3 last:border-b-0">
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="truncate text-sm font-medium">{food.name}</p>
                    <p className="num text-xs text-fg-subtle">{e.quantity} × {food.serving} · P {m.protein.toFixed(1)} · C {m.carbs.toFixed(1)} · F {m.fat.toFixed(1)}</p>
                  </div>
                  <select value={e.meal} onChange={(ev) => updateFood(e.id, { meal: ev.target.value as MealType })} aria-label="Move to meal"
                    className="h-9 rounded-lg border border-white/10 bg-ink-800 px-2 text-xs text-fg-muted">
                    {MEALS.map((mm) => <option key={mm} value={mm}>{MEAL_LABELS[mm]}</option>)}
                  </select>
                  <Stepper label={`${food.name} servings`} value={e.quantity} onChange={(q) => updateFood(e.id, { quantity: q })} step={0.5} min={0.5} max={20} format={(v) => `${v}×`} />
                  <span className="num w-16 text-right text-sm font-semibold">{Math.round(m.calories)}<span className="text-xs font-normal text-fg-subtle"> kcal</span></span>
                  <button onClick={() => remove(e)} className="grid h-9 w-9 place-items-center rounded-lg text-fg-subtle hover:bg-danger/10 hover:text-danger" aria-label={`Delete ${food.name}`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </Card>
  );
}
