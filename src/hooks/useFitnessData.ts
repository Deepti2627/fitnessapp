import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useAppStore } from '@/store/useAppStore';
import { fromKey } from '@/lib/date';
import { dayStats, currentStreak, sumMacros } from '@/lib/stats';
import { badgeStatuses, challengeStatuses, levelInfo, totalXp, type ChallengeContext } from '@/lib/gamification';
import { LIBRARY_WORKOUTS } from '@/data/workouts';
import type { Workout } from '@/types';
import { useToday } from './useToday';

export function useDayStats(date?: string) {
  const today = useToday();
  const key = date ?? today;
  const { sessions, activity, weightKg } = useAppStore(useShallow((s) => ({ sessions: s.sessions, activity: s.activity, weightKg: s.profile?.weightKg ?? 70 })));
  return useMemo(() => dayStats(key, sessions, activity, weightKg), [key, sessions, activity, weightKg]);
}

export function useDayNutrition(date: string) {
  const foodEntries = useAppStore((s) => s.foodEntries);
  return useMemo(() => {
    const entries = foodEntries.filter((e) => e.date === date);
    return { entries, totals: sumMacros(entries) };
  }, [foodEntries, date]);
}

export function useStreak() {
  const sessions = useAppStore((s) => s.sessions);
  const today = useToday();
  return useMemo(() => currentStreak(sessions, fromKey(today)), [sessions, today]);
}

export function useXp() {
  const { sessions, claimed } = useAppStore(useShallow((s) => ({ sessions: s.sessions, claimed: s.claimed })));
  return useMemo(() => {
    const xp = totalXp(sessions, claimed);
    return { xp, ...levelInfo(xp) };
  }, [sessions, claimed]);
}

function useChallengeContext(): ChallengeContext {
  const today = useToday();
  const { sessions, activity, foodEntries, goals, weightKg } = useAppStore(useShallow((s) => ({
    sessions: s.sessions, activity: s.activity, foodEntries: s.foodEntries, goals: s.goals, weightKg: s.profile?.weightKg ?? 70,
  })));
  return useMemo(() => {
    const now = new Date();
    // Keep "now" anchored to the reactive day key.
    const anchored = fromKey(today);
    anchored.setHours(now.getHours(), now.getMinutes());
    return { now: anchored, sessions, activity, foodEntries, goals, weightKg };
  }, [today, sessions, activity, foodEntries, goals, weightKg]);
}

export function useChallenges() {
  const ctx = useChallengeContext();
  const claimed = useAppStore((s) => s.claimed);
  return useMemo(() => challengeStatuses(ctx, claimed), [ctx, claimed]);
}

export function useBadges() {
  const ctx = useChallengeContext();
  const claimed = useAppStore((s) => s.claimed);
  const { level } = useXp();
  return useMemo(() => badgeStatuses(ctx, claimed, level), [ctx, claimed, level]);
}

/** Find a workout by id across the library, the active plan and saved generated workouts. */
export function useWorkoutLookup() {
  const { plan, savedWorkouts } = useAppStore(useShallow((s) => ({ plan: s.plan, savedWorkouts: s.savedWorkouts })));
  return useMemo(() => {
    const all = new Map<string, Workout>();
    LIBRARY_WORKOUTS.forEach((w) => all.set(w.id, w));
    plan?.days.forEach((d) => d.workout && all.set(d.workout.id, d.workout));
    savedWorkouts.forEach((w) => all.set(w.id, w));
    return (id: string | null | undefined) => (id ? all.get(id) : undefined);
  }, [plan, savedWorkouts]);
}
