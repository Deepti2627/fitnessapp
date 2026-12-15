import { addDays, daysBetween, fromKey, startOfWeek, toKey } from '@/lib/date';
import type { DayStats } from '@/lib/stats';

export type RangePreset = '7d' | '30d' | '90d' | '1y' | 'custom';
export const PRESET_DAYS: Record<Exclude<RangePreset, 'custom'>, number> = { '7d': 7, '30d': 30, '90d': 90, '1y': 365 };

export interface DateRange { from: string; to: string }

export function presetRange(preset: Exclude<RangePreset, 'custom'>, today: string): DateRange {
  return { from: toKey(addDays(fromKey(today), -(PRESET_DAYS[preset] - 1))), to: today };
}

export function rangeKeys({ from, to }: DateRange): string[] {
  const n = daysBetween(fromKey(from), fromKey(to)) + 1;
  return Array.from({ length: Math.max(0, n) }, (_, i) => toKey(addDays(fromKey(from), i)));
}

export type Bucket = 'day' | 'week' | 'month';
export const bucketFor = (days: number): Bucket => (days <= 31 ? 'day' : days <= 180 ? 'week' : 'month');

function bucketKey(key: string, bucket: Bucket): string {
  if (bucket === 'day') return key;
  if (bucket === 'week') return toKey(startOfWeek(fromKey(key)));
  return key.slice(0, 7) + '-01';
}

export function bucketLabel(key: string, bucket: Bucket): string {
  const d = fromKey(key);
  if (bucket === 'month') return d.toLocaleDateString(undefined, { month: 'short', year: '2-digit' });
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export interface BucketRow { key: string; label: string; workouts: number; activeMinutes: number; caloriesBurned: number; steps: number; days: number }

/** Aggregate daily stats into day/week/month buckets. Steps are averaged per day; the rest are summed. */
export function aggregate(days: DayStats[], bucket: Bucket): BucketRow[] {
  const map = new Map<string, BucketRow>();
  for (const d of days) {
    const k = bucketKey(d.date, bucket);
    const row = map.get(k) ?? { key: k, label: bucketLabel(k, bucket), workouts: 0, activeMinutes: 0, caloriesBurned: 0, steps: 0, days: 0 };
    row.workouts += d.workouts; row.activeMinutes += d.activeMinutes; row.caloriesBurned += d.caloriesBurned; row.steps += d.steps; row.days += 1;
    map.set(k, row);
  }
  return [...map.values()].map((r) => ({ ...r, steps: Math.round(r.steps / Math.max(1, r.days)) }));
}
