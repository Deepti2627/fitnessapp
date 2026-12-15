import type { MotivationState } from '@/types';
import quotes from '@/data/motivation.json';

export const QUOTES = quotes as string[];

/** How many recent thoughts are excluded when choosing the next one. */
export const RECENT_WINDOW = 20;

/** Choose a thought for `today` that wasn't shown recently. Pure apart from `random`. */
export function nextThought(cur: MotivationState | null, today: string, random: () => number = Math.random): MotivationState {
  const recent = cur?.recent ?? [];
  const excluded = new Set(recent.slice(-Math.min(RECENT_WINDOW, QUOTES.length - 1)));
  if (cur) excluded.add(cur.index);
  const pool = QUOTES.map((_, i) => i).filter((i) => !excluded.has(i));
  const index = pool[Math.floor(random() * pool.length)] ?? 0;
  return { date: today, index, recent: [...recent, index].slice(-RECENT_WINDOW) };
}

export interface MotivationContext {
  name: string;
  streak: number;
  workedOutToday: boolean;
  stepsPct: number;
}

/** A short, personal supporting line based on today's state. */
export function supportingMessage({ name, streak, workedOutToday, stepsPct }: MotivationContext): string {
  if (workedOutToday && streak >= 3) return `${streak} days in a row, ${name}. That's what consistency looks like.`;
  if (workedOutToday) return `Workout done today. Recover well and come back stronger, ${name}.`;
  if (streak >= 2) return `You're on a ${streak}-day streak. One session today keeps it alive.`;
  if (stepsPct >= 0.8) return `You're close to your step goal. A short walk finishes the job.`;
  if (streak === 1) return 'You trained yesterday. Back it up with another session today.';
  return `Today is a fresh start, ${name}. Even a 15-minute session counts.`;
}
