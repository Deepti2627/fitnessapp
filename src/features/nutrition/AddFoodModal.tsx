import { ArrowLeft, Search, SearchX } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { EmptyState, Stepper } from '@/components/ui/Feedback';
import { Select } from '@/components/ui/Field';
import { toast } from '@/components/ui/Toast';
import { FOODS, MEALS, MEAL_LABELS } from '@/data/catalog';
import { entryMacros } from '@/lib/stats';
import { useAppStore } from '@/store/useAppStore';
import type { FoodItem, MealType } from '@/types';

const CATEGORIES = ['All', ...new Set(FOODS.map((f) => f.category))];

export function AddFoodModal({ open, onClose, date, meal: initialMeal }: { open: boolean; onClose: () => void; date: string; meal: MealType }) {
  const addFood = useAppStore((s) => s.addFood);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [picked, setPicked] = useState<FoodItem | null>(null);
  const [qty, setQty] = useState(1);
  const [meal, setMeal] = useState<MealType>(initialMeal);

  useEffect(() => {
    if (open) { setQuery(''); setCategory('All'); setPicked(null); setQty(1); setMeal(initialMeal); }
  }, [open, initialMeal]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FOODS.filter((f) => (category === 'All' || f.category === category) && (!q || f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q)));
  }, [query, category]);

  const preview = picked ? entryMacros({ foodId: picked.id, quantity: qty }) : null;
  const submit = () => {
    if (!picked) return;
    addFood({ date, meal, foodId: picked.id, quantity: qty });
    toast(`${picked.name} added to ${MEAL_LABELS[meal].toLowerCase()}`);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={picked ? picked.name : `Add to ${MEAL_LABELS[initialMeal]}`} description={picked ? `${picked.serving} · ${picked.servingGrams} g` : 'Search the local food database'} size="md"
      footer={picked ? <><Button variant="ghost" onClick={() => setPicked(null)} icon={<ArrowLeft className="h-4 w-4" />}>Back</Button><Button onClick={submit}>Add food</Button></> : undefined}>
      {!picked ? (
        <div className="space-y-4">
          <label className="relative block">
            <span className="sr-only">Search foods</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
            <input autoFocus type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Roti, dal, paneer, banana…" className="field pl-10" />
          </label>
          <div className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1">
            {CATEGORIES.map((c) => <Chip key={c} active={category === c} onClick={() => setCategory(c)}>{c}</Chip>)}
          </div>
          {results.length === 0 ? (
            <EmptyState icon={<SearchX className="h-6 w-6" />} title="No foods found" description="Try a simpler term like 'rice' or 'egg'." />
          ) : (
            <ul className="-mx-2 max-h-[46vh] overflow-y-auto">
              {results.map((f) => (
                <li key={f.id}>
                  <button onClick={() => setPicked(f)} className="flex w-full items-center justify-between gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-white/[0.04]">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{f.name}</span>
                      <span className="block text-xs text-fg-subtle">{f.serving} · P {f.protein}g · C {f.carbs}g · F {f.fat}g</span>
                    </span>
                    <span className="num shrink-0 text-sm font-semibold">{f.calories}<span className="text-xs font-normal text-fg-subtle"> kcal</span></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-5">
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <p className="mb-1.5 text-xs font-medium text-fg-muted">Servings</p>
              <Stepper label="servings" value={qty} onChange={setQty} step={0.5} min={0.5} max={20} format={(v) => `${v}×`} />
            </div>
            <Select label="Meal" value={meal} onChange={(e) => setMeal(e.target.value as MealType)} options={MEALS.map((m) => ({ value: m, label: MEAL_LABELS[m] }))} className="min-w-40 flex-1" />
          </div>
          {preview && (
            <div className="grid grid-cols-4 gap-2 text-center">
              {[['Calories', Math.round(preview.calories), 'kcal'], ['Protein', preview.protein.toFixed(1), 'g'], ['Carbs', preview.carbs.toFixed(1), 'g'], ['Fat', preview.fat.toFixed(1), 'g']].map(([l, v, u]) => (
                <div key={String(l)} className="rounded-xl bg-white/[0.04] p-3"><p className="num text-lg font-bold">{v}<span className="text-xs font-normal text-fg-subtle"> {u}</span></p><p className="text-[11px] text-fg-subtle">{l}</p></div>
              ))}
            </div>
          )}
          <p className="text-xs text-fg-subtle">Values are approximate and vary with recipe, brand and portion size.</p>
        </form>
      )}
    </Modal>
  );
}
