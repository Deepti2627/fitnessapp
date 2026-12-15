import type { Workout, WorkoutSession } from '@/types';
import { uid } from '@/lib/id';
import { estimateWorkoutCalories, totalSets } from '@/lib/workoutMath';
import { sessionXp } from '@/lib/gamification';
import type { PlayerState } from './playerReducer';

/** Turn the player's logs into a persisted session. Calories reflect only the sets actually completed. */
export function sessionFromPlayer(workout: Workout, state: PlayerState, durationSec: number, weightKg: number): WorkoutSession {
  const exercises = workout.exercises
    .map((it) => ({ exerciseId: it.exerciseId, sets: state.logs[it.exerciseId] ?? [] }))
    .filter((e) => e.sets.length > 0);
  const completedSets = exercises.reduce((s, e) => s + e.sets.length, 0);
  const performed = workout.exercises.map((it) => ({ ...it, sets: state.logs[it.exerciseId]?.length ?? 0 }));
  const sets = totalSets(workout.exercises);
  const focus = workout.focus.length ? workout.focus : ['full_body' as const];
  return {
    id: uid('s-'),
    workoutId: workout.id,
    workoutName: workout.name,
    completedAt: new Date().toISOString(),
    durationSec: Math.max(60, Math.round(durationSec)),
    calories: estimateWorkoutCalories(performed, weightKg),
    focus,
    exercises,
    totalSets: sets,
    completedSets,
    xp: sessionXp(durationSec, completedSets, sets),
  };
}
