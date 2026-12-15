import type { Profile, Workout, WorkoutPlan, WorkoutSession } from '@/types';
import { LIBRARY_WORKOUTS } from '@/data/workouts';
import { getExercise, levelRank } from '@/data/catalog';
import { hashString } from './random';
import { recentFocus, sessionsOn } from './stats';
import { toKey } from './date';

export interface Recommendation {
  workout: Workout;
  reason: string;
  isRestDay: boolean;
  doneToday: boolean;
}

export function canDoWorkout(w: Workout, profile: Pick<Profile, 'equipment' | 'level'>): boolean {
  if (levelRank(w.level) > levelRank(profile.level)) return false;
  return w.exercises.every((it) => getExercise(it.exerciseId)?.equipment.every((e) => e === 'bodyweight' || profile.equipment.includes(e)));
}

/** Pick today's workout: the active plan wins, otherwise a rules-based choice from the library. */
export function recommendToday(profile: Profile, sessions: WorkoutSession[], plan: WorkoutPlan | null, now = new Date()): Recommendation {
  const doneToday = sessionsOn(sessions, toKey(now)).length > 0;
  const recovery = LIBRARY_WORKOUTS.find((w) => w.id === 'active-recovery')!;

  if (plan) {
    const day = plan.days.find((d) => d.weekday === now.getDay());
    if (day?.workout) return { workout: day.workout, reason: `Scheduled in your weekly plan: ${day.label}.`, isRestDay: false, doneToday };
    return { workout: recovery, reason: 'Today is a rest day in your plan. Light movement helps you recover.', isRestDay: true, doneToday };
  }

  const isTrainingDay = profile.workoutDays.includes(now.getDay());
  if (!isTrainingDay) {
    return { workout: recovery, reason: "Today isn't one of your training days. Try some easy active recovery.", isRestDay: true, doneToday };
  }

  const recent = recentFocus(sessions, 1, now);
  const candidates = LIBRARY_WORKOUTS.filter((w) => w.id !== 'active-recovery' && canDoWorkout(w, profile));
  const scored = candidates.map((w) => {
    let score = 0;
    if (w.goals.includes(profile.goal)) score += 5;
    if (w.level === profile.level) score += 3;
    if (profile.preferredStyles.includes(w.style)) score += 2;
    if (w.focus.some((f) => recent.includes(f) && f !== 'cardio')) score -= 6;
    if (Math.abs(w.durationMin - profile.sessionMinutes) <= 10) score += 2;
    score += (hashString(w.id + toKey(now)) % 100) / 100; // daily variety, stable within a day
    return { w, score };
  }).sort((a, b) => b.score - a.score);

  const pick = scored[0]?.w ?? recovery;
  const reason = recent.length
    ? `Matches your goal and gives the muscles you trained recently (${recent.slice(0, 2).join(', ').replace('_', ' ')}) time to recover.`
    : 'Matches your goal, level and available equipment.';
  return { workout: pick, reason, isRestDay: false, doneToday };
}
