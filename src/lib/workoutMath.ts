import type { WorkoutExercise } from '@/types';
import { getExercise } from '@/data/catalog';

/** Seconds a single rep takes on average, including the lowering phase. */
export const SECONDS_PER_REP = 3;

export function workSeconds(item: Pick<WorkoutExercise, 'exerciseId' | 'reps' | 'durationSec'>): number {
  const ex = getExercise(item.exerciseId);
  if (ex?.mode === 'time') return item.durationSec;
  return Math.max(15, item.reps * SECONDS_PER_REP);
}

export function estimateWorkoutSeconds(items: WorkoutExercise[]): number {
  return items.reduce((sum, it) => {
    const work = workSeconds(it) * it.sets;
    const rest = it.restSec * Math.max(0, it.sets - 1);
    const transition = 20;
    return sum + work + rest + transition;
  }, 0);
}

export const estimateWorkoutMinutes = (items: WorkoutExercise[]) =>
  Math.max(5, Math.round(estimateWorkoutSeconds(items) / 60));

/** Approximate kcal for a workout, scaled by body weight relative to a 70 kg reference. */
export function estimateWorkoutCalories(items: WorkoutExercise[], weightKg = 70): number {
  const scale = weightKg / 70;
  const total = items.reduce((sum, it) => {
    const ex = getExercise(it.exerciseId);
    if (!ex) return sum;
    const intensity = ex.mode === 'time' ? it.durationSec / Math.max(1, ex.durationSec) : it.reps / Math.max(1, ex.reps);
    return sum + ex.caloriesPerSet * it.sets * intensity;
  }, 0);
  return Math.round(total * scale);
}

export const totalSets = (items: WorkoutExercise[]) => items.reduce((s, it) => s + it.sets, 0);
