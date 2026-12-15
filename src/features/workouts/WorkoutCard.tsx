import { motion } from 'framer-motion';
import { Clock, Flame, ListChecks, Play, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ExerciseArt } from '@/components/ExerciseArt';
import { LEVEL_LABELS, MUSCLE_LABELS } from '@/data/catalog';
import { estimateWorkoutCalories } from '@/lib/workoutMath';
import type { Workout } from '@/types';

const LEVEL_BARS = { beginner: 1, intermediate: 2, advanced: 3 } as const;

export function LevelMeter({ level }: { level: Workout['level'] }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-850/95 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-fg">
      <span className="flex items-end gap-[2px]" aria-hidden>
        {[1, 2, 3].map((b) => <span key={b} className={`w-[3px] rounded-sm ${b <= LEVEL_BARS[level] ? 'bg-fg' : 'bg-fg/20'}`} style={{ height: 4 + b * 3 }} />)}
      </span>
      {LEVEL_LABELS[level]}
    </span>
  );
}

export function WorkoutCard({ workout, weightKg = 70, index = 0 }: { workout: Workout; weightKg?: number; index?: number }) {
  const focus = workout.focus[0] ?? 'full_body';
  return (
    <motion.article layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 8) * 0.04 }}
      className="card card-hover group flex flex-col overflow-hidden">
      <Link to={`/workouts/${workout.id}`} className="relative block">
        <ExerciseArt group={focus} variant="banner" className="h-36 rounded-none" />
        <span className="absolute right-3 top-3"><LevelMeter level={workout.level} /></span>
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <Link to={`/workouts/${workout.id}`}>
          <h3 className="font-display text-2xl font-bold uppercase leading-[1.05] transition group-hover:text-accent-ink">{workout.name}</h3>
        </Link>
        <p className="mt-1.5 line-clamp-2 flex-1 text-sm text-fg-muted">{workout.description}</p>
        <dl className="mt-4 grid grid-cols-3 gap-2 text-xs">
          <div className="rounded-xl bg-ink-800 px-2.5 py-2"><dt className="flex items-center gap-1 text-fg-subtle"><Clock className="h-3.5 w-3.5" />Time</dt><dd className="num mt-0.5 text-base">{workout.durationMin} min</dd></div>
          <div className="rounded-xl bg-ink-800 px-2.5 py-2"><dt className="flex items-center gap-1 text-fg-subtle"><ListChecks className="h-3.5 w-3.5" />Moves</dt><dd className="num mt-0.5 text-base">{workout.exercises.length}</dd></div>
          <div className="rounded-xl bg-ink-800 px-2.5 py-2"><dt className="flex items-center gap-1 text-fg-subtle"><Flame className="h-3.5 w-3.5" />Burn</dt><dd className="num mt-0.5 text-base">~{estimateWorkoutCalories(workout.exercises, weightKg)}</dd></div>
        </dl>
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-fg-muted">
            <Target className="h-3.5 w-3.5 shrink-0 text-accent-ink" />
            <span className="truncate">{workout.focus.slice(0, 3).map((f) => MUSCLE_LABELS[f]).join(' · ')}</span>
          </span>
          <Link to={`/workout-player?id=${workout.id}`} aria-label={`Start ${workout.name}`}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-lime-400 px-4 text-sm font-bold text-on-accent transition hover:bg-lime-500 active:scale-95">
            <Play className="h-3.5 w-3.5 fill-current" /> Start
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
