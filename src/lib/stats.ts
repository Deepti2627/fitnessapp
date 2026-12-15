import type { DailyActivity, FoodEntry, MuscleGroup, WorkoutSession } from '@/types';
import { getFood } from '@/data/catalog';
import { addDays, daysBetween, fromKey, isoToKey, lastNDays, startOfWeek, toKey } from './date';
import { stepsToCalories } from './fitness';

export interface Macros { calories: number; protein: number; carbs: number; fat: number; fiber: number }
export const EMPTY_MACROS: Macros = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };

export function entryMacros(entry: Pick<FoodEntry, 'foodId' | 'quantity'>): Macros {
  const food = getFood(entry.foodId);
  if (!food) return EMPTY_MACROS;
  const q = entry.quantity;
  return {
    calories: food.calories * q, protein: food.protein * q, carbs: food.carbs * q, fat: food.fat * q, fiber: food.fiber * q,
  };
}

export function sumMacros(entries: Pick<FoodEntry, 'foodId' | 'quantity'>[]): Macros {
  return entries.reduce<Macros>((acc, e) => {
    const m = entryMacros(e);
    return {
      calories: acc.calories + m.calories, protein: acc.protein + m.protein, carbs: acc.carbs + m.carbs,
      fat: acc.fat + m.fat, fiber: acc.fiber + m.fiber,
    };
  }, { ...EMPTY_MACROS });
}

export const sessionsOn = (sessions: WorkoutSession[], key: string) => sessions.filter((s) => isoToKey(s.completedAt) === key);

export interface DayStats {
  date: string;
  steps: number;
  waterMl: number;
  workouts: number;
  activeMinutes: number;
  workoutCalories: number;
  caloriesBurned: number;
}

export function dayStats(date: string, sessions: WorkoutSession[], activity: Record<string, DailyActivity>, weightKg = 70): DayStats {
  const daySessions = sessionsOn(sessions, date);
  const act = activity[date] ?? { steps: 0, waterMl: 0 };
  const workoutCalories = daySessions.reduce((s, x) => s + x.calories, 0);
  return {
    date,
    steps: act.steps,
    waterMl: act.waterMl,
    workouts: daySessions.length,
    activeMinutes: Math.round(daySessions.reduce((s, x) => s + x.durationSec, 0) / 60),
    workoutCalories,
    caloriesBurned: workoutCalories + stepsToCalories(act.steps, weightKg),
  };
}

export function rangeStats(days: number, sessions: WorkoutSession[], activity: Record<string, DailyActivity>, weightKg = 70, end = new Date()) {
  return lastNDays(days, end).map((d) => dayStats(d, sessions, activity, weightKg));
}

/** Consecutive days with at least one workout, ending today (or yesterday if today has none yet). */
export function currentStreak(sessions: WorkoutSession[], today = new Date()): number {
  const days = new Set(sessions.map((s) => isoToKey(s.completedAt)));
  let cursor = days.has(toKey(today)) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(toKey(cursor))) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function longestStreak(sessions: WorkoutSession[]): number {
  const keys = [...new Set(sessions.map((s) => isoToKey(s.completedAt)))].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const k of keys) {
    run = prev && daysBetween(fromKey(prev), fromKey(k)) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }
  return best;
}

export function sessionsThisWeek(sessions: WorkoutSession[], now = new Date()): WorkoutSession[] {
  const start = startOfWeek(now).getTime();
  return sessions.filter((s) => new Date(s.completedAt).getTime() >= start);
}

/** Muscle groups trained in the last `days` days, most recent first. */
export function recentFocus(sessions: WorkoutSession[], days = 2, now = new Date()): MuscleGroup[] {
  const cutoff = addDays(now, -days).getTime();
  const out = new Set<MuscleGroup>();
  [...sessions]
    .filter((s) => new Date(s.completedAt).getTime() >= cutoff)
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    .forEach((s) => s.focus.forEach((f) => out.add(f)));
  return [...out];
}

export interface PersonalRecord {
  exerciseId: string;
  bestReps: number;
  bestWeightKg: number;
  bestDurationSec: number;
  achievedAt: string;
}

export function personalRecords(sessions: WorkoutSession[]): PersonalRecord[] {
  const map = new Map<string, PersonalRecord>();
  for (const s of sessions) {
    for (const ex of s.exercises) {
      for (const set of ex.sets) {
        const cur = map.get(ex.exerciseId) ?? { exerciseId: ex.exerciseId, bestReps: 0, bestWeightKg: 0, bestDurationSec: 0, achievedAt: s.completedAt };
        let improved = false;
        if (set.reps > cur.bestReps) { cur.bestReps = set.reps; improved = true; }
        if (set.weightKg > cur.bestWeightKg) { cur.bestWeightKg = set.weightKg; improved = true; }
        if (set.durationSec > cur.bestDurationSec) { cur.bestDurationSec = set.durationSec; improved = true; }
        if (improved) cur.achievedAt = s.completedAt;
        map.set(ex.exerciseId, cur);
      }
    }
  }
  return [...map.values()].sort((a, b) => b.achievedAt.localeCompare(a.achievedAt));
}

/** Total reps performed for an exercise within a set of sessions. */
export function totalReps(sessions: WorkoutSession[], exerciseIds: string[]): number {
  const ids = new Set(exerciseIds);
  return sessions.reduce((sum, s) => sum + s.exercises
    .filter((e) => ids.has(e.exerciseId))
    .reduce((a, e) => a + e.sets.reduce((b, set) => b + set.reps, 0), 0), 0);
}
