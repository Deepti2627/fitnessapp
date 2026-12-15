import { Search, SearchX, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/Feedback';
import { Select } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { toast } from '@/components/ui/Toast';
import { LIBRARY_WORKOUTS } from '@/data/workouts';
import { GOAL_LABELS, GOALS, LEVEL_LABELS, LEVELS } from '@/data/catalog';
import { CATEGORIES, CategoryGrid, type Category, inCategory } from './CategoryGrid';
import { canDoWorkout } from '@/lib/recommendation';
import { useAppStore } from '@/store/useAppStore';
import type { Goal, Level } from '@/types';
import { WorkoutCard } from './WorkoutCard';

export function LibraryTab() {
  const { profile, saved } = useAppStore(useShallow((s) => ({ profile: s.profile!, saved: s.savedWorkouts })));
  const removeSaved = useAppStore((s) => s.removeSavedWorkout);
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState<Level | 'all'>('all');
  const [goal, setGoal] = useState<Goal | 'all'>('all');
  const [focus, setFocus] = useState<Category | 'all'>('all');
  const [onlyMine, setOnlyMine] = useState(false);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LIBRARY_WORKOUTS.filter((w) =>
      (!q || w.name.toLowerCase().includes(q) || w.description.toLowerCase().includes(q)) &&
      (level === 'all' || w.level === level) &&
      (goal === 'all' || w.goals.includes(goal)) &&
      (focus === 'all' || w.focus.some((f) => inCategory(f, focus))) &&
      (!onlyMine || canDoWorkout(w, { ...profile, level: 'advanced' })));
  }, [query, level, goal, focus, onlyMine, profile]);

  const counts = useMemo(() => Object.fromEntries(CATEGORIES.map((c) => [c.id, LIBRARY_WORKOUTS.filter((w) => w.focus.some((f) => inCategory(f, c.id))).length])), []);

  const clear = () => { setQuery(''); setLevel('all'); setGoal('all'); setFocus('all'); setOnlyMine(false); };

  return (
    <div className="space-y-6">
      {saved.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-xl font-bold uppercase">Your generated workouts</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {saved.map((w, i) => (
              <div key={w.id} className="relative">
                <WorkoutCard workout={w} weightKg={profile.weightKg} index={i} />
                <button onClick={() => { removeSaved(w.id); toast('Workout removed', 'info'); }} className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-lg bg-ink-900/80 text-fg-subtle hover:text-danger" aria-label={`Remove ${w.name}`}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div>
          <h2 className="mb-3 font-display text-xl font-bold uppercase">Train by muscle</h2>
          <CategoryGrid active={focus} onSelect={setFocus} counts={counts} />
        </div>
        <div className="grid gap-3 md:grid-cols-[1fr_auto_auto]">
          <label className="relative">
            <span className="sr-only">Search workouts</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search workouts…" className="field pl-10" type="search" />
          </label>
          <Select aria-label="Difficulty" value={level} onChange={(e) => setLevel(e.target.value as Level | 'all')} options={[{ value: 'all', label: 'All levels' }, ...LEVELS.map((l) => ({ value: l, label: LEVEL_LABELS[l] }))]} />
          <Select aria-label="Goal" value={goal} onChange={(e) => setGoal(e.target.value as Goal | 'all')} options={[{ value: 'all', label: 'All goals' }, ...GOALS.map((g) => ({ value: g, label: GOAL_LABELS[g] }))]} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Chip active={onlyMine} onClick={() => setOnlyMine((v) => !v)}>Only my equipment</Chip>
          <span className="num ml-auto text-xs text-fg-subtle">{results.length} workout{results.length === 1 ? '' : 's'}</span>
        </div>
        {results.length === 0 ? (
          <EmptyState icon={<SearchX className="h-6 w-6" />} title="No workouts match" description="Try removing a filter or searching for something else." action={<Button size="sm" variant="secondary" onClick={clear}>Clear filters</Button>} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {results.map((w, i) => <WorkoutCard key={w.id} workout={w} weightKg={profile.weightKg} index={i} />)}
          </div>
        )}
      </section>
    </div>
  );
}
