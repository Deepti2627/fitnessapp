import { describe, expect, it } from 'vitest';
import { EXERCISES, FOODS, getExercise, getFood } from '@/data/catalog';
import { LIBRARY_WORKOUTS } from '@/data/workouts';
import { generateDailyWorkout, generatePlan, isAvailable, validateInput } from './workoutGenerator';
import { coachRespond, findExercise, normalize } from './coachEngine';
import { createDemoData } from './demoData';
import { bmi, bmiCategory, recommendGoals } from './fitness';
import { challengeStatuses, levelInfo, totalXp, xpForLevel, badgeStatuses } from './gamification';
import { currentStreak, longestStreak, personalRecords, sumMacros } from './stats';
import { recommendToday } from './recommendation';
import { addDays, toKey } from './date';
import type { GeneratorInput, WorkoutSession } from '@/types';
import { estimateWorkoutSeconds } from './workoutMath';

const baseInput: GeneratorInput = { goal: 'muscle_building', level: 'intermediate', equipment: ['bodyweight', 'dumbbells', 'bench'], durationMin: 40, days: [1, 3, 5], targets: [] };

describe('data integrity', () => {
  it('every muscle group has exercises', () => {
    for (const g of ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'legs', 'abs', 'full_body', 'cardio']) {
      expect(EXERCISES.filter((e) => e.muscleGroup === g).length).toBeGreaterThanOrEqual(5);
    }
  });
  it('library workouts reference real exercises', () => {
    for (const w of LIBRARY_WORKOUTS) for (const it of w.exercises) expect(getExercise(it.exerciseId), it.exerciseId).toBeDefined();
  });
  it('includes the required Indian foods', () => {
    for (const name of ['roti', 'rice', 'dal', 'paneer', 'egg', 'oats', 'milk', 'banana', 'apple', 'chicken', 'curd', 'vegetables']) {
      expect(FOODS.some((f) => f.name.toLowerCase().includes(name)), name).toBe(true);
    }
  });
});

describe('workout generator', () => {
  it('creates one workout per selected day and rest days otherwise', () => {
    const plan = generatePlan(baseInput);
    expect(plan.days).toHaveLength(7);
    expect(plan.days.filter((d) => d.workout).map((d) => d.weekday).sort()).toEqual([1, 3, 5]);
  });
  it('respects equipment and level', () => {
    const plan = generatePlan({ ...baseInput, equipment: ['bodyweight'], level: 'beginner' });
    for (const d of plan.days) for (const it of d.workout?.exercises ?? []) {
      expect(isAvailable(getExercise(it.exerciseId)!, ['bodyweight'], 'beginner')).toBe(true);
    }
  });
  it('fits roughly within the requested duration', () => {
    for (const durationMin of [20, 30, 45, 60]) {
      const plan = generatePlan({ ...baseInput, durationMin, goal: 'general_fitness', equipment: ['bodyweight', 'dumbbells'] });
      for (const d of plan.days) if (d.workout) {
        const min = estimateWorkoutSeconds(d.workout.exercises) / 60;
        expect(min).toBeLessThanOrEqual(durationMin * 1.15);
        expect(d.workout.exercises.length).toBeGreaterThanOrEqual(3);
      }
    }
  });
  it('is deterministic for the same input', () => {
    expect(generatePlan(baseInput).days).toEqual(generatePlan(baseInput).days);
  });
  it('uses strength prescriptions for strength goal', () => {
    const plan = generatePlan({ ...baseInput, goal: 'strength', equipment: ['barbell', 'bench', 'dumbbells'], level: 'advanced', durationMin: 60 });
    const loaded = plan.days.flatMap((d) => d.workout?.exercises ?? []).filter((it) => getExercise(it.exerciseId)!.equipment.includes('barbell'));
    expect(loaded.some((it) => it.reps === 5)).toBe(true);
  });
  it('daily workout focuses on targets', () => {
    const w = generateDailyWorkout({ ...baseInput, targets: ['legs'] });
    expect(w.exercises.filter((it) => getExercise(it.exerciseId)!.muscleGroup === 'legs').length).toBeGreaterThanOrEqual(2);
  });
  it('validates input', () => {
    expect(validateInput({ ...baseInput, days: [] })).not.toHaveLength(0);
    expect(() => generatePlan({ ...baseInput, days: [] })).toThrow();
  });
});

describe('coach', () => {
  const data = createDemoData();
  const ctx = { profile: data.profile!, sessions: data.sessions, plan: null, random: () => 0 };
  it('normalises push-up variations', () => {
    expect(normalize('How do I do PUSHUPS?')).toBe('how do i do push up');
    expect(findExercise(normalize('pushups form'))?.id).toBe('push-up');
  });
  it('explains exercise technique', () => {
    const r = coachRespond('How do I do a squat?', ctx);
    expect(r.intent).toBe('technique');
    expect(r.text).toContain('Squat');
  });
  it('answers FAQs from the knowledge base', () => {
    expect(coachRespond('how much protein should I eat', ctx).intent).toBe('kb:protein');
    expect(coachRespond('I want to lose belly fat', ctx).intent).toBe('kb:lose-weight');
  });
  it('suggests rest/training', () => {
    expect(coachRespond('Should I rest today?', ctx).intent).toBe('rest');
  });
  it('suggests workouts by muscle group', () => {
    const r = coachRespond('suggest a chest workout', ctx);
    expect(r.intent).toBe('suggest');
    expect(r.text.toLowerCase()).toContain('chest');
  });
  it('motivates and falls back gracefully', () => {
    expect(coachRespond('motivate me', ctx).intent).toBe('motivation');
    expect(coachRespond('what is the capital of france', ctx).intent).toBe('fallback');
  });
});

describe('fitness & stats', () => {
  it('computes BMI', () => {
    expect(bmi(70, 175)).toBe(22.9);
    expect(bmiCategory(22.9).label).toBe('Healthy range');
    expect(bmiCategory(31).label).toBe('Obese range');
  });
  it('recommends sensible goals', () => {
    const g = recommendGoals({ weightKg: 70, heightCm: 175, age: 30, gender: 'male', goal: 'weight_loss', level: 'beginner', workoutDays: [1, 3, 5], sessionMinutes: 30 });
    expect(g.calorieIntake).toBeGreaterThan(1500);
    expect(g.calorieIntake).toBeLessThan(2600);
    expect(g.proteinG).toBe(112);
  });
  it('sums macros', () => {
    const roti = getFood('roti-whole-wheat-chapati')!;
    expect(sumMacros([{ foodId: roti.id, quantity: 2 }]).calories).toBe(roti.calories * 2);
  });
  it('computes streaks', () => {
    const now = new Date(2026, 5, 10, 12);
    const mk = (d: number) => ({ completedAt: addDays(now, -d).toISOString() } as WorkoutSession);
    expect(currentStreak([mk(1), mk(2), mk(3), mk(5)], now)).toBe(3);
    expect(currentStreak([mk(0), mk(1)], now)).toBe(2);
    expect(currentStreak([mk(2)], now)).toBe(0);
    expect(longestStreak([mk(1), mk(2), mk(3), mk(5), mk(6)])).toBe(3);
  });
});

describe('gamification & demo data', () => {
  it('levels up at thresholds', () => {
    expect(levelInfo(0).level).toBe(1);
    expect(levelInfo(xpForLevel(3)).level).toBe(3);
    expect(levelInfo(xpForLevel(3) - 1).level).toBe(2);
  });
  it('demo data is consistent', () => {
    const d = createDemoData();
    expect(d.sessions.length).toBeGreaterThan(30);
    for (const e of d.foodEntries) expect(getFood(e.foodId), e.foodId).toBeDefined();
    expect(d.activity[toKey(new Date())].steps).toBe(4280);
    expect(currentStreak(d.sessions)).toBeGreaterThanOrEqual(5);
    expect(personalRecords(d.sessions).length).toBeGreaterThan(5);
    const ctx = { now: new Date(), sessions: d.sessions, activity: d.activity, foodEntries: d.foodEntries, goals: d.goals, weightKg: 70 };
    const statuses = challengeStatuses(ctx, d.claimed);
    expect(statuses.length).toBeGreaterThan(8);
    const xp = totalXp(d.sessions, d.claimed);
    expect(badgeStatuses(ctx, d.claimed, levelInfo(xp).level).some((b) => b.unlocked)).toBe(true);
    const rec = recommendToday(d.profile!, d.sessions, null);
    expect(rec.workout.exercises.length).toBeGreaterThan(0);
  });
});
