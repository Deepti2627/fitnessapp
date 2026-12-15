import type { ClaimedChallenge, DailyActivity, DailyGoals, FoodEntry, WorkoutSession } from '@/types';
import { addDays, isoToKey, lastNDays, startOfWeek, toKey } from './date';
import { dayStats, longestStreak, sessionsOn, sessionsThisWeek, sumMacros, totalReps } from './stats';

/* ---------------- XP & levels ---------------- */

export function sessionXp(durationSec: number, completedSets: number, totalSets: number): number {
  const minutes = durationSec / 60;
  const completion = totalSets > 0 ? completedSets / totalSets : 0;
  const bonus = completion >= 1 ? 25 : 0;
  return Math.round(30 + Math.min(minutes, 90) * 2 + completedSets * 2 + bonus);
}

/** Cumulative XP required to reach a level (level 1 = 0 XP). */
export const xpForLevel = (level: number) => 100 * (level - 1) * level;

export const LEVEL_TITLES = ['Rookie', 'Mover', 'Regular', 'Committed', 'Athlete', 'Warrior', 'Elite', 'Champion', 'Legend', 'Titan'];

export function levelInfo(xp: number) {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  const floor = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return {
    level,
    title: LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, Math.floor((level - 1) / 2))],
    xpIntoLevel: xp - floor,
    xpForNext: next - floor,
    progress: (xp - floor) / (next - floor),
  };
}

export function totalXp(sessions: WorkoutSession[], claimed: ClaimedChallenge[]): number {
  return sessions.reduce((s, x) => s + x.xp, 0) + claimed.reduce((s, c) => s + c.xp, 0);
}

/* ---------------- Challenges ---------------- */

export interface ChallengeContext {
  now: Date;
  sessions: WorkoutSession[];
  activity: Record<string, DailyActivity>;
  foodEntries: FoodEntry[];
  goals: DailyGoals;
  weightKg: number;
}

export interface ChallengeDef {
  id: string;
  period: 'daily' | 'weekly';
  title: string;
  description: string;
  xp: number;
  target: number;
  unit: string;
  icon: 'footprints' | 'droplet' | 'timer' | 'dumbbell' | 'utensils' | 'flame' | 'calendar' | 'target';
  progress: (ctx: ChallengeContext) => number;
}

const SQUAT_IDS = ['bodyweight-squat', 'goblet-squat', 'barbell-back-squat', 'jump-squat', 'bulgarian-split-squat', 'dumbbell-thruster'];

export const CHALLENGES: ChallengeDef[] = [
  { id: 'steps-5k', period: 'daily', title: 'Step it up', description: 'Complete 5,000 steps today.', xp: 40, target: 5000, unit: 'steps', icon: 'footprints',
    progress: (c) => c.activity[toKey(c.now)]?.steps ?? 0 },
  { id: 'water-2l', period: 'daily', title: 'Hydration station', description: 'Drink 2 litres of water today.', xp: 30, target: 2000, unit: 'ml', icon: 'droplet',
    progress: (c) => c.activity[toKey(c.now)]?.waterMl ?? 0 },
  { id: 'workout-20', period: 'daily', title: 'Twenty strong', description: 'Complete a workout of at least 20 minutes.', xp: 50, target: 20, unit: 'min', icon: 'timer',
    progress: (c) => Math.round(Math.max(0, ...sessionsOn(c.sessions, toKey(c.now)).map((s) => s.durationSec)) / 60) },
  { id: 'squats-50', period: 'daily', title: 'Squat squad', description: 'Perform 50 squats in your workouts today.', xp: 40, target: 50, unit: 'reps', icon: 'dumbbell',
    progress: (c) => totalReps(sessionsOn(c.sessions, toKey(c.now)), SQUAT_IDS) },
  { id: 'log-meals', period: 'daily', title: 'Mindful eater', description: 'Log food in 3 different meals today.', xp: 25, target: 3, unit: 'meals', icon: 'utensils',
    progress: (c) => new Set(c.foodEntries.filter((e) => e.date === toKey(c.now)).map((e) => e.meal)).size },
  { id: 'protein-goal', period: 'daily', title: 'Protein power', description: 'Hit your daily protein goal.', xp: 30, target: 100, unit: '%', icon: 'target',
    progress: (c) => Math.round((sumMacros(c.foodEntries.filter((e) => e.date === toKey(c.now))).protein / Math.max(1, c.goals.proteinG)) * 100) },
  { id: 'week-3-workouts', period: 'weekly', title: 'Consistency is key', description: 'Complete 3 workouts this week.', xp: 150, target: 3, unit: 'workouts', icon: 'calendar',
    progress: (c) => sessionsThisWeek(c.sessions, c.now).length },
  { id: 'week-35k-steps', period: 'weekly', title: 'Weekly wanderer', description: 'Walk 35,000 steps this week.', xp: 120, target: 35000, unit: 'steps', icon: 'footprints',
    progress: (c) => weekKeys(c.now).reduce((s, k) => s + (c.activity[k]?.steps ?? 0), 0) },
  { id: 'week-90-min', period: 'weekly', title: 'Active hour and a half', description: 'Log 90 active workout minutes this week.', xp: 120, target: 90, unit: 'min', icon: 'timer',
    progress: (c) => Math.round(sessionsThisWeek(c.sessions, c.now).reduce((s, x) => s + x.durationSec, 0) / 60) },
  { id: 'week-water-5', period: 'weekly', title: 'Hydration habit', description: 'Hit your water goal on 5 days this week.', xp: 100, target: 5, unit: 'days', icon: 'droplet',
    progress: (c) => weekKeys(c.now).filter((k) => (c.activity[k]?.waterMl ?? 0) >= c.goals.waterMl).length },
  { id: 'week-burn-2000', period: 'weekly', title: 'Furnace', description: 'Burn 2,000 kcal through workouts and steps this week.', xp: 130, target: 2000, unit: 'kcal', icon: 'flame',
    progress: (c) => weekKeys(c.now).reduce((s, k) => s + dayStats(k, c.sessions, c.activity, c.weightKg).caloriesBurned, 0) },
];

function weekKeys(now: Date): string[] {
  const start = startOfWeek(now);
  const out: string[] = [];
  for (let d = start; toKey(d) <= toKey(now); d = addDays(d, 1)) out.push(toKey(d));
  return out;
}

/** Unique key for a challenge instance – resets daily or weekly. */
export function challengeKey(def: ChallengeDef, now: Date): string {
  return def.period === 'daily' ? `${def.id}@${toKey(now)}` : `${def.id}@w${toKey(startOfWeek(now))}`;
}

export interface ChallengeStatus {
  def: ChallengeDef;
  key: string;
  value: number;
  pct: number;
  complete: boolean;
  claimed: boolean;
}

export function challengeStatuses(ctx: ChallengeContext, claimed: ClaimedChallenge[]): ChallengeStatus[] {
  const claimedKeys = new Set(claimed.map((c) => c.key));
  return CHALLENGES.map((def) => {
    const value = def.progress(ctx);
    const key = challengeKey(def, ctx.now);
    return { def, key, value, pct: Math.min(1, value / def.target), complete: value >= def.target, claimed: claimedKeys.has(key) };
  });
}

/* ---------------- Badges ---------------- */

export interface BadgeDef {
  id: string;
  name: string;
  description: string;
  icon: 'trophy' | 'flame' | 'droplet' | 'footprints' | 'zap' | 'sunrise' | 'moon' | 'star' | 'crown' | 'utensils' | 'medal' | 'award';
  check: (ctx: ChallengeContext & { claimed: ClaimedChallenge[]; level: number }) => boolean;
}

export const BADGES: BadgeDef[] = [
  { id: 'first-workout', name: 'First Rep', description: 'Complete your first workout.', icon: 'star', check: (c) => c.sessions.length >= 1 },
  { id: 'ten-workouts', name: 'Double Digits', description: 'Complete 10 workouts.', icon: 'medal', check: (c) => c.sessions.length >= 10 },
  { id: 'fifty-workouts', name: 'Half Century', description: 'Complete 50 workouts.', icon: 'crown', check: (c) => c.sessions.length >= 50 },
  { id: 'streak-3', name: 'On a Roll', description: 'Work out 3 days in a row.', icon: 'flame', check: (c) => longestStreak(c.sessions) >= 3 },
  { id: 'streak-7', name: 'Week Warrior', description: 'Work out 7 days in a row.', icon: 'flame', check: (c) => longestStreak(c.sessions) >= 7 },
  { id: 'step-master', name: 'Step Master', description: 'Walk 10,000 steps in a single day.', icon: 'footprints', check: (c) => Object.values(c.activity).some((a) => a.steps >= 10000) },
  { id: 'hydration-hero', name: 'Hydration Hero', description: 'Hit your water goal on 7 days.', icon: 'droplet', check: (c) => Object.values(c.activity).filter((a) => a.waterMl >= c.goals.waterMl).length >= 7 },
  { id: 'calorie-crusher', name: 'Calorie Crusher', description: 'Burn 5,000 kcal in workouts.', icon: 'zap', check: (c) => c.sessions.reduce((s, x) => s + x.calories, 0) >= 5000 },
  { id: 'early-bird', name: 'Early Bird', description: 'Finish a workout before 8 am.', icon: 'sunrise', check: (c) => c.sessions.some((s) => new Date(s.completedAt).getHours() < 8) },
  { id: 'night-owl', name: 'Night Owl', description: 'Finish a workout after 9 pm.', icon: 'moon', check: (c) => c.sessions.some((s) => new Date(s.completedAt).getHours() >= 21) },
  { id: 'nutrition-ninja', name: 'Nutrition Ninja', description: 'Log food on 7 different days.', icon: 'utensils', check: (c) => new Set(c.foodEntries.map((e) => e.date)).size >= 7 },
  { id: 'challenger', name: 'Challenger', description: 'Claim 10 challenges.', icon: 'trophy', check: (c) => c.claimed.length >= 10 },
  { id: 'level-5', name: 'Rising Star', description: 'Reach level 5.', icon: 'award', check: (c) => c.level >= 5 },
  { id: 'level-10', name: 'Elite Status', description: 'Reach level 10.', icon: 'crown', check: (c) => c.level >= 10 },
];

export function badgeStatuses(ctx: ChallengeContext, claimed: ClaimedChallenge[], level: number) {
  return BADGES.map((b) => ({ ...b, unlocked: b.check({ ...ctx, claimed, level }) }));
}

/** Days in the last `n` days on which at least one workout happened. */
export function activeDayCount(sessions: WorkoutSession[], n: number, now = new Date()) {
  const days = new Set(sessions.map((s) => isoToKey(s.completedAt)));
  return lastNDays(n, now).filter((k) => days.has(k)).length;
}
