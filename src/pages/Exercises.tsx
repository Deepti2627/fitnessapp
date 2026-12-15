import { Flame, Search, SearchX } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { PageHeader, EmptyState } from '@/components/ui/Feedback';
import { Tag } from '@/components/ui/Chip';
import { Select } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { ExerciseArt } from '@/components/ExerciseArt';
import { EQUIPMENT_LABELS, EQUIPMENT_LIST, EXERCISES, LEVEL_LABELS, LEVELS, MUSCLE_LABELS, getExercise } from '@/data/catalog';
import { CATEGORIES, CategoryGrid, type Category, inCategory } from '@/features/workouts/CategoryGrid';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import type { Equipment, Exercise, Level } from '@/types';

const levelTone = { beginner: 'lime', intermediate: 'blue', advanced: 'orange' } as const;

function ExerciseDetail({ ex }: { ex: Exercise }) {
  return (
    <div className="space-y-5">
      <ExerciseArt group={ex.muscleGroup} variant="banner" title={ex.name} className="h-40 w-full rounded-2xl" label={`${ex.name} illustration`} />
      <div className="flex flex-wrap gap-1.5">
        <Tag tone={levelTone[ex.difficulty]}>{LEVEL_LABELS[ex.difficulty]}</Tag>
        <Tag>{MUSCLE_LABELS[ex.muscleGroup]}</Tag>
        {ex.secondary.map((s) => <Tag key={s}>{MUSCLE_LABELS[s]}</Tag>)}
      </div>
      <div className="grid grid-cols-4 gap-2 text-center">
        {[['Sets', ex.sets], [ex.mode === 'time' ? 'Time' : 'Reps', ex.mode === 'time' ? `${ex.durationSec}s` : ex.reps], ['Rest', `${ex.restSec}s`], ['kcal/set', `~${ex.caloriesPerSet}`]].map(([l, v]) => (
          <div key={String(l)} className="rounded-xl bg-white/[0.04] p-3"><p className="num text-lg font-bold">{v}</p><p className="text-[11px] text-fg-subtle">{l}</p></div>
        ))}
      </div>
      <div>
        <p className="eyebrow mb-2">How to do it</p>
        <ol className="space-y-2">
          {ex.instructions.map((s, i) => (
            <li key={s} className="flex gap-3 text-sm text-fg-muted"><span className="num grid h-6 w-6 shrink-0 place-items-center rounded-full bg-lime-400/15 text-xs font-bold text-accent-ink">{i + 1}</span>{s}</li>
          ))}
        </ol>
      </div>
      {ex.tips.length > 0 && <div className="rounded-xl bg-lime-400/[0.06] px-4 py-3 text-sm text-accent-ink">{ex.tips.join(' ')}</div>}
      <p className="text-xs text-fg-subtle">Equipment: {ex.equipment.map((e) => EQUIPMENT_LABELS[e]).join(' + ')}. Calories are rough estimates for a 70 kg adult.</p>
    </div>
  );
}

export default function Exercises() {
  useDocumentTitle('Exercise library');
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const muscleParam = params.get('muscle');
  const [muscle, setMuscle] = useState<Category | 'all'>(() => {
    if (muscleParam === 'biceps' || muscleParam === 'triceps') return 'arms';
    return CATEGORIES.find((c) => c.id === muscleParam)?.id ?? 'all';
  });
  const [level, setLevel] = useState<Level | 'all'>('all');
  const [equipment, setEquipment] = useState<Equipment | 'all'>('all');
  const selected = getExercise(params.get('focus') ?? '');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EXERCISES.filter((e) =>
      (!q || e.name.toLowerCase().includes(q) || MUSCLE_LABELS[e.muscleGroup].toLowerCase().includes(q)) &&
      (muscle === 'all' || inCategory(e.muscleGroup, muscle) || e.secondary.some((g) => inCategory(g, muscle))) &&
      (level === 'all' || e.difficulty === level) &&
      (equipment === 'all' || e.equipment.includes(equipment)));
  }, [query, muscle, level, equipment]);

  const counts = useMemo(() => Object.fromEntries(CATEGORIES.map((c) => [c.id, EXERCISES.filter((e) => inCategory(e.muscleGroup, c.id)).length])), []);

  const openEx = (id: string | null) => {
    const next = new URLSearchParams(params);
    if (id) next.set('focus', id); else next.delete('focus');
    setParams(next, { replace: true });
  };
  const clear = () => { setQuery(''); setMuscle('all'); setLevel('all'); setEquipment('all'); };

  return (
    <div>
      <PageHeader eyebrow="Learn" title="Exercise library" description={`${EXERCISES.length} exercises with step-by-step instructions, stored locally on your device.`} />
      <div className="mb-4 grid gap-3 md:grid-cols-[1fr_auto_auto]">
        <label className="relative">
          <span className="sr-only">Search exercises</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or muscle…" className="field pl-10" />
        </label>
        <Select aria-label="Difficulty" value={level} onChange={(e) => setLevel(e.target.value as Level | 'all')} options={[{ value: 'all', label: 'All difficulties' }, ...LEVELS.map((l) => ({ value: l, label: LEVEL_LABELS[l] }))]} />
        <Select aria-label="Equipment" value={equipment} onChange={(e) => setEquipment(e.target.value as Equipment | 'all')} options={[{ value: 'all', label: 'All equipment' }, ...EQUIPMENT_LIST.map((e) => ({ value: e, label: EQUIPMENT_LABELS[e] }))]} />
      </div>
      <div className="mb-6">
        <CategoryGrid active={muscle} onSelect={setMuscle} counts={counts} />
      </div>
      <p className="num mb-3 text-xs text-fg-subtle">{results.length} result{results.length === 1 ? '' : 's'}</p>
      {results.length === 0 ? (
        <EmptyState icon={<SearchX className="h-6 w-6" />} title="No exercises found" description="Try a different search or clear your filters." action={<Button size="sm" variant="secondary" onClick={clear}>Clear filters</Button>} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {results.map((ex, i) => (
            <motion.button key={ex.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.02 }}
              onClick={() => openEx(ex.id)} className="card flex items-center gap-4 p-4 text-left transition hover:border-lime-400/25">
              <ExerciseArt group={ex.muscleGroup} className="h-14 w-14 shrink-0" iconClass="h-6 w-6" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{ex.name}</p>
                <p className="truncate text-xs text-fg-subtle">{MUSCLE_LABELS[ex.muscleGroup]} · {ex.equipment.map((e) => EQUIPMENT_LABELS[e]).join(', ')}</p>
                <div className="mt-2 flex items-center gap-2">
                  <Tag tone={levelTone[ex.difficulty]}>{LEVEL_LABELS[ex.difficulty]}</Tag>
                  <span className="num text-[11px] text-fg-subtle">{ex.sets} × {ex.mode === 'time' ? `${ex.durationSec}s` : ex.reps}</span>
                  <span className="num flex items-center gap-0.5 text-[11px] text-fg-subtle"><Flame className="h-3 w-3" />{ex.caloriesPerSet * ex.sets}</span>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      )}
      <Modal open={!!selected} onClose={() => openEx(null)} title={selected?.name ?? ''} size="md">
        {selected && <ExerciseDetail ex={selected} />}
      </Modal>
    </div>
  );
}
