import type { Equipment, Gender, Goal, Level, Profile, WorkoutStyle } from '@/types';

/** Editable form state. Numeric fields are kept as strings so inputs can be cleared while typing. */
export interface ProfileDraft {
  name: string;
  age: string;
  heightCm: string;
  weightKg: string;
  targetWeightKg: string;
  gender: Gender;
  goal: Goal;
  level: Level;
  preferredStyles: WorkoutStyle[];
  equipment: Equipment[];
  workoutDays: number[];
  sessionMinutes: number;
}

export type DraftErrors = Partial<Record<keyof ProfileDraft, string>>;

export const emptyDraft = (): ProfileDraft => ({
  name: '', age: '', heightCm: '', weightKg: '', targetWeightKg: '', gender: 'unspecified', goal: 'general_fitness', level: 'beginner',
  preferredStyles: ['strength'], equipment: ['bodyweight'], workoutDays: [1, 3, 5], sessionMinutes: 30,
});

export const draftFromProfile = (p: Profile): ProfileDraft => ({
  ...p, age: String(p.age), heightCm: String(p.heightCm), weightKg: String(p.weightKg), targetWeightKg: p.targetWeightKg ? String(p.targetWeightKg) : '',
});

const num = (s: string) => (s.trim() === '' ? NaN : Number(s));

export function validateDraft(d: ProfileDraft, fields: (keyof ProfileDraft)[]): DraftErrors {
  const e: DraftErrors = {};
  const check = (k: keyof ProfileDraft, msg: string | false) => { if (fields.includes(k) && msg) e[k] = msg; };
  check('name', !d.name.trim() ? 'Please enter your name.' : d.name.trim().length > 40 && 'Name must be 40 characters or fewer.');
  const age = num(d.age);
  check('age', (!Number.isInteger(age) || age < 13 || age > 100) && 'Enter an age between 13 and 100.');
  const h = num(d.heightCm);
  check('heightCm', (!(h >= 100) || h > 250) && 'Enter a height between 100 and 250 cm.');
  const w = num(d.weightKg);
  check('weightKg', (!(w >= 30) || w > 300) && 'Enter a weight between 30 and 300 kg.');
  const tw = num(d.targetWeightKg);
  check('targetWeightKg', d.targetWeightKg.trim() !== '' && (!(tw >= 30) || tw > 300) && 'Target weight must be between 30 and 300 kg.');
  check('equipment', !d.equipment.length && 'Choose at least one option.');
  check('workoutDays', !d.workoutDays.length && 'Choose at least one day.');
  check('preferredStyles', !d.preferredStyles.length && 'Choose at least one style.');
  return e;
}

export function draftToProfile(d: ProfileDraft, createdAt = new Date().toISOString()): Profile {
  return {
    name: d.name.trim(), age: Number(d.age), heightCm: Number(d.heightCm), weightKg: Math.round(Number(d.weightKg) * 10) / 10,
    targetWeightKg: d.targetWeightKg.trim() ? Number(d.targetWeightKg) : undefined, gender: d.gender, goal: d.goal, level: d.level,
    preferredStyles: d.preferredStyles, equipment: d.equipment.includes('bodyweight') ? d.equipment : ['bodyweight', ...d.equipment],
    workoutDays: [...d.workoutDays].sort(), sessionMinutes: d.sessionMinutes, createdAt,
  };
}

export const toggle = <T,>(list: T[], item: T): T[] => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
