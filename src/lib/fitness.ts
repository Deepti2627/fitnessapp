import type { DailyGoals, Gender, Goal, Level, Profile } from '@/types';

export function bmi(weightKg: number, heightCm: number): number {
  if (!weightKg || !heightCm) return 0;
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}

export type BmiCategory = { label: string; tone: 'info' | 'good' | 'warn' | 'bad' };

/** WHO adult categories. */
export function bmiCategory(value: number): BmiCategory {
  if (value <= 0) return { label: '—', tone: 'info' };
  if (value < 18.5) return { label: 'Underweight', tone: 'info' };
  if (value < 25) return { label: 'Healthy range', tone: 'good' };
  if (value < 30) return { label: 'Overweight', tone: 'warn' };
  return { label: 'Obese range', tone: 'bad' };
}

/** Mifflin–St Jeor basal metabolic rate. */
export function bmr(weightKg: number, heightCm: number, age: number, gender: Gender): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  if (gender === 'male') return base + 5;
  if (gender === 'female') return base - 161;
  return base - 78; // midpoint when not specified
}

const ACTIVITY_BY_DAYS = (days: number) => (days <= 1 ? 1.25 : days <= 3 ? 1.375 : days <= 5 ? 1.55 : 1.7);

const GOAL_CALORIE_ADJUST: Record<Goal, number> = {
  weight_loss: -450, muscle_building: 300, strength: 150, general_fitness: 0, endurance: 100,
};

const PROTEIN_PER_KG: Record<Goal, number> = {
  weight_loss: 1.6, muscle_building: 1.8, strength: 1.7, general_fitness: 1.2, endurance: 1.4,
};

const STEP_GOAL: Record<Level, number> = { beginner: 6000, intermediate: 8000, advanced: 10000 };

export function recommendGoals(p: Pick<Profile, 'weightKg' | 'heightCm' | 'age' | 'gender' | 'goal' | 'level' | 'workoutDays' | 'sessionMinutes'>): DailyGoals {
  const tdee = bmr(p.weightKg, p.heightCm, p.age, p.gender) * ACTIVITY_BY_DAYS(p.workoutDays.length);
  const calorieIntake = Math.max(1200, Math.round((tdee + GOAL_CALORIE_ADJUST[p.goal]) / 10) * 10);
  const proteinG = Math.round(p.weightKg * PROTEIN_PER_KG[p.goal]);
  const fatG = Math.round((calorieIntake * 0.27) / 9);
  const carbsG = Math.max(50, Math.round((calorieIntake - proteinG * 4 - fatG * 9) / 4));
  return {
    steps: STEP_GOAL[p.level],
    caloriesBurned: p.goal === 'weight_loss' ? 550 : 450,
    activeMinutes: Math.max(20, Math.min(90, p.sessionMinutes)),
    waterMl: Math.round((p.weightKg * 35) / 250) * 250,
    calorieIntake,
    proteinG,
    carbsG,
    fatG,
    workoutsPerWeek: Math.max(1, p.workoutDays.length),
  };
}

/** Rough walking energy: ~0.04 kcal per step for a 70 kg adult. */
export const stepsToCalories = (steps: number, weightKg = 70) => Math.round(steps * 0.04 * (weightKg / 70));
export const stepsToKm = (steps: number, heightCm = 170) => Math.round(((steps * heightCm * 0.414) / 100000) * 10) / 10;

export const clampPct = (value: number, goal: number) => (goal > 0 ? Math.min(1, Math.max(0, value / goal)) : 0);
