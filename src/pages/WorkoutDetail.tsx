import { ArrowLeft, ChevronDown, Clock, Dumbbell, Flame, Layers, Play, SearchX } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';
import { Tag } from '@/components/ui/Chip';
import { ExerciseArt } from '@/components/ExerciseArt';
import { RestTimer } from '@/features/workouts/RestTimer';
import { EQUIPMENT_LABELS, GOAL_LABELS, LEVEL_LABELS, MUSCLE_LABELS, STYLE_LABELS, getExercise } from '@/data/catalog';
import { useWorkoutLookup } from '@/hooks/useFitnessData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAppStore } from '@/store/useAppStore';
import { estimateWorkoutCalories, totalSets } from '@/lib/workoutMath';
import { cn } from '@/lib/cn';

export default function WorkoutDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const workout = useWorkoutLookup()(id);
  const weightKg = useAppStore((s) => s.profile?.weightKg ?? 70);
  const [open, setOpen] = useState<string | null>(null);
  useDocumentTitle(workout?.name ?? 'Workout');

  if (!workout) {
    return <EmptyState className="mt-10" icon={<SearchX className="h-6 w-6" />} title="Workout not found" description="It may have been removed, or the link is incorrect." action={<Link to="/workouts"><Button size="sm">Back to workouts</Button></Link>} />;
  }
  const equipment = [...new Set(workout.exercises.flatMap((it) => getExercise(it.exerciseId)?.equipment ?? []))];

  return (
    <div>
      <button onClick={() => navigate(-1)} className="mb-4 inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg"><ArrowLeft className="h-4 w-4" /> Back</button>
      <div className="card relative mb-6 overflow-hidden p-6 sm:p-8">
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <ExerciseArt group={workout.focus[0] ?? 'full_body'} className="h-24 w-24 shrink-0 rounded-3xl" iconClass="h-10 w-10" />
          <div className="flex-1">
            <div className="mb-2 flex flex-wrap gap-1.5">
              <Tag tone="lime">{LEVEL_LABELS[workout.level]}</Tag><Tag>{STYLE_LABELS[workout.style]}</Tag>
              {workout.goals.map((g) => <Tag key={g}>{GOAL_LABELS[g]}</Tag>)}
              {workout.source === 'generated' && <Tag tone="blue">Generated for you</Tag>}
            </div>
            <h1 className="font-display text-4xl font-bold uppercase leading-none sm:text-5xl">{workout.name}</h1>
            <p className="mt-2 max-w-2xl text-fg-muted">{workout.description}</p>
          </div>
          <Link to={`/workout-player?id=${workout.id}`}><Button size="lg" icon={<Play className="h-4 w-4 fill-current" />}>Start workout</Button></Link>
        </div>
        <div className="relative mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { icon: Clock, label: 'Duration', value: `${workout.durationMin} min` },
            { icon: Flame, label: 'Est. calories', value: `${estimateWorkoutCalories(workout.exercises, weightKg)} kcal` },
            { icon: Dumbbell, label: 'Exercises', value: workout.exercises.length },
            { icon: Layers, label: 'Total sets', value: totalSets(workout.exercises) },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl bg-white/[0.03] p-4">
              <s.icon className="mb-2 h-4 w-4 text-accent-ink" />
              <p className="num text-xl font-bold">{s.value}</p>
              <p className="text-xs text-fg-subtle">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold">Exercises</h2>
          <ol className="space-y-2.5">
            {workout.exercises.map((it, i) => {
              const ex = getExercise(it.exerciseId);
              if (!ex) return null;
              const isOpen = open === it.exerciseId;
              return (
                <li key={it.exerciseId} className="card overflow-hidden p-0">
                  <button className="flex w-full items-center gap-4 p-4 text-left" onClick={() => setOpen(isOpen ? null : it.exerciseId)} aria-expanded={isOpen}>
                    <span className="num w-5 text-sm text-fg-subtle">{i + 1}</span>
                    <ExerciseArt group={ex.muscleGroup} className="h-12 w-12 shrink-0 rounded-xl" iconClass="h-5 w-5" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{ex.name}</p>
                      <p className="text-xs text-fg-subtle">{MUSCLE_LABELS[ex.muscleGroup]} · {ex.equipment.map((e) => EQUIPMENT_LABELS[e]).join(', ')}</p>
                    </div>
                    <div className="num text-right text-sm">
                      <p className="font-semibold">{it.sets} × {it.reps ? it.reps : `${it.durationSec}s`}</p>
                      <p className="text-xs text-fg-subtle">{it.restSec}s rest</p>
                    </div>
                    <ChevronDown className={cn('h-4 w-4 text-fg-subtle transition', isOpen && 'rotate-180')} />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                        <div className="border-t border-white/[0.06] px-5 py-4 text-sm">
                          <ol className="list-decimal space-y-1.5 pl-5 text-fg-muted">{ex.instructions.map((s) => <li key={s}>{s}</li>)}</ol>
                          {ex.tips.length > 0 && <p className="mt-3 rounded-xl bg-lime-400/[0.06] px-3 py-2 text-xs text-accent-ink">{ex.tips.join(' ')}</p>}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ol>
        </section>
        <aside className="space-y-4">
          <RestTimer />
          <div className="card p-5">
            <p className="eyebrow mb-3">Equipment needed</p>
            <div className="flex flex-wrap gap-1.5">{equipment.map((e) => <Tag key={e}>{EQUIPMENT_LABELS[e]}</Tag>)}</div>
          </div>
        </aside>
      </div>
    </div>
  );
}
