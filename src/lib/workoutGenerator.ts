import type { Equipment, Exercise, GeneratorInput, Goal, Level, MuscleGroup, PlanDay, Workout, WorkoutExercise, WorkoutPlan, WorkoutStyle } from '@/types';
import { EXERCISES, GOAL_LABELS, WEEKDAYS_LONG, levelRank } from '@/data/catalog';
import { hashString, seededRandom, shuffle } from './random';
import { estimateWorkoutSeconds } from './workoutMath';

/* ---------- Session templates: ordered muscle-group slots ---------- */

type TemplateId =
  | 'push' | 'pull' | 'legs' | 'upper' | 'lower' | 'full_a' | 'full_b' | 'full_c'
  | 'full_circuit' | 'hiit_cardio' | 'cardio_core' | 'cardio_intervals' | 'legs_endurance';

interface Template { name: string; style: WorkoutStyle; slots: MuscleGroup[] }

const TEMPLATES: Record<TemplateId, Template> = {
  push: { name: 'Push Day', style: 'strength', slots: ['chest', 'shoulders', 'triceps', 'chest', 'shoulders', 'triceps', 'abs'] },
  pull: { name: 'Pull Day', style: 'strength', slots: ['back', 'biceps', 'back', 'biceps', 'back', 'abs'] },
  legs: { name: 'Leg Day', style: 'strength', slots: ['legs', 'legs', 'legs', 'abs', 'legs', 'abs'] },
  upper: { name: 'Upper Body', style: 'strength', slots: ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'chest', 'back'] },
  lower: { name: 'Lower Body & Core', style: 'strength', slots: ['legs', 'legs', 'abs', 'legs', 'abs', 'legs'] },
  full_a: { name: 'Full Body A', style: 'strength', slots: ['legs', 'chest', 'back', 'shoulders', 'abs', 'biceps', 'triceps'] },
  full_b: { name: 'Full Body B', style: 'strength', slots: ['legs', 'back', 'chest', 'full_body', 'abs', 'shoulders'] },
  full_c: { name: 'Full Body C', style: 'strength', slots: ['full_body', 'legs', 'shoulders', 'back', 'chest', 'abs'] },
  full_circuit: { name: 'Fat-Burn Circuit', style: 'circuit', slots: ['full_body', 'legs', 'chest', 'cardio', 'back', 'abs', 'cardio'] },
  hiit_cardio: { name: 'HIIT Cardio', style: 'hiit', slots: ['cardio', 'full_body', 'cardio', 'legs', 'cardio', 'abs'] },
  cardio_core: { name: 'Cardio & Core', style: 'cardio', slots: ['cardio', 'abs', 'cardio', 'abs', 'full_body', 'cardio'] },
  cardio_intervals: { name: 'Cardio Intervals', style: 'cardio', slots: ['cardio', 'cardio', 'full_body', 'cardio', 'abs', 'cardio'] },
  legs_endurance: { name: 'Leg Endurance', style: 'circuit', slots: ['legs', 'cardio', 'legs', 'abs', 'cardio', 'legs'] },
};

/** Weekly split chosen from the goal and number of training days. */
export function chooseSplit(goal: Goal, days: number): TemplateId[] {
  let cycle: TemplateId[];
  switch (goal) {
    case 'muscle_building':
    case 'strength':
      cycle = days <= 3 ? ['full_a', 'full_b', 'full_c'] : days === 4 ? ['upper', 'lower', 'upper', 'lower'] : ['push', 'pull', 'legs', 'upper', 'lower', 'push', 'pull'];
      break;
    case 'weight_loss':
      cycle = days <= 2 ? ['full_circuit', 'hiit_cardio'] : ['full_circuit', 'hiit_cardio', 'full_b', 'cardio_core', 'full_circuit', 'hiit_cardio', 'cardio_core'];
      break;
    case 'endurance':
      cycle = ['cardio_intervals', 'full_circuit', 'legs_endurance', 'cardio_core', 'hiit_cardio', 'full_b', 'cardio_intervals'];
      break;
    default:
      cycle = days <= 2 ? ['full_a', 'full_b'] : ['full_a', 'cardio_core', 'full_b', 'upper', 'lower', 'hiit_cardio', 'full_c'];
  }
  return Array.from({ length: days }, (_, i) => cycle[i % cycle.length]);
}

/* ---------- Prescription (sets / reps / rest) ---------- */

interface Prescription { sets: number; reps: number; timeSec: number; restSec: number }

const PRESCRIPTIONS: Record<Goal, Prescription> = {
  strength: { sets: 5, reps: 5, timeSec: 40, restSec: 150 },
  muscle_building: { sets: 4, reps: 10, timeSec: 40, restSec: 75 },
  weight_loss: { sets: 3, reps: 15, timeSec: 40, restSec: 30 },
  endurance: { sets: 3, reps: 18, timeSec: 50, restSec: 30 },
  general_fitness: { sets: 3, reps: 12, timeSec: 35, restSec: 60 },
};

export function prescriptionFor(goal: Goal, level: Level, ex: Exercise): Prescription {
  const base = PRESCRIPTIONS[goal];
  const levelAdj = level === 'beginner' ? -1 : level === 'advanced' ? 1 : 0;
  // Bodyweight strength work can't be loaded heavily, so use higher reps for strength goals.
  const unloaded = ex.equipment.every((e) => e === 'bodyweight' || e === 'resistance_band');
  const reps = goal === 'strength' && unloaded ? 10 : base.reps;
  const isCardio = ex.muscleGroup === 'cardio' || ex.muscleGroup === 'full_body';
  return {
    // Beginners only drop a set on high-volume goals; low-volume circuits stay at 3 sets.
    sets: Math.max(2, Math.min(6, base.sets + (levelAdj < 0 && base.sets < 4 ? 0 : levelAdj))),
    reps: Math.max(5, reps + (level === 'beginner' ? -2 : 0)),
    timeSec: ex.durationSec >= 300 ? ex.durationSec : base.timeSec + levelAdj * 10,
    restSec: isCardio && goal !== 'strength' ? Math.min(base.restSec, 45) : base.restSec,
  };
}

/* ---------- Exercise selection ---------- */

export function isAvailable(ex: Exercise, equipment: Equipment[], level: Level): boolean {
  if (levelRank(ex.difficulty) > levelRank(level)) return false;
  return ex.equipment.every((e) => e === 'bodyweight' || equipment.includes(e));
}

function pickExercise(group: MuscleGroup, pool: Exercise[], used: Set<string>, weekUse: Map<string, number>, level: Level, rand: () => number): Exercise | undefined {
  const score = (ex: Exercise) => {
    let s = 0;
    if (ex.muscleGroup === group) s += 10;
    else if (ex.secondary.includes(group)) s += 4;
    else return -Infinity;
    if (ex.difficulty === level) s += 3;
    if (ex.durationSec >= 300) s -= 6; // long steady cardio only as a fallback
    s -= (weekUse.get(ex.id) ?? 0) * 3;
    return s + rand();
  };
  const ranked = pool.filter((ex) => !used.has(ex.id)).map((ex) => ({ ex, s: score(ex) })).filter((x) => x.s > -Infinity).sort((a, b) => b.s - a.s);
  return ranked[0]?.ex;
}

function injectTargets(slots: MuscleGroup[], targets: MuscleGroup[], template: TemplateId): MuscleGroup[] {
  if (!targets.length) return slots;
  const general = template.startsWith('full') || template === 'upper' || template === 'lower';
  const relevant = targets.filter((t) => general || slots.includes(t));
  // Prioritise targeted groups by putting one extra slot for each near the start.
  return [slots[0], ...relevant, ...slots.slice(1)];
}

export interface BuildOptions {
  input: GeneratorInput;
  template: TemplateId | Template;
  seed: number;
  weekUse?: Map<string, number>;
  id: string;
  name?: string;
}

export function buildSession({ input, template, seed, weekUse = new Map(), id, name }: BuildOptions): Workout {
  const rand = seededRandom(seed);
  const tpl = typeof template === 'string' ? TEMPLATES[template] : template;
  const pool = shuffle(EXERCISES.filter((ex) => isAvailable(ex, input.equipment, input.level)), rand);
  const slots = typeof template === 'string' ? injectTargets(tpl.slots, input.targets, template) : tpl.slots;
  const targetSec = input.durationMin * 60;
  const used = new Set<string>();
  const items: WorkoutExercise[] = [];

  const toItem = (ex: Exercise): WorkoutExercise => {
    const p = prescriptionFor(input.goal, input.level, ex);
    const longCardio = ex.durationSec >= 300;
    return {
      exerciseId: ex.id,
      sets: longCardio ? 1 : p.sets,
      reps: ex.mode === 'reps' ? p.reps : 0,
      durationSec: ex.mode === 'time' ? p.timeSec : 0,
      restSec: longCardio ? 0 : p.restSec,
    };
  };

  // Fill slots (cycling if needed) until the time budget or the exercise cap is reached.
  const maxExercises = Math.max(4, Math.min(8, Math.round(input.durationMin / 4.5)));
  for (let i = 0; i < slots.length * 2 && items.length < maxExercises && estimateWorkoutSeconds(items) < targetSec; i++) {
    const ex = pickExercise(slots[i % slots.length], pool, used, weekUse, input.level, rand);
    if (!ex) continue;
    const item = toItem(ex);
    if (items.length >= 3 && estimateWorkoutSeconds([...items, item]) > targetSec * 1.12) continue;
    used.add(ex.id);
    items.push(item);
  }

  // Too long? Drop exercises from the end first (keep at least 3), then trim sets.
  let guard = 0;
  while (estimateWorkoutSeconds(items) > targetSec * 1.12 && guard++ < 50) {
    const reducible = [...items].reverse().find((it) => it.sets > 2);
    if (items.length > 3) items.pop();
    else if (reducible) reducible.sets--;
    else break;
  }
  // Too short? Add sets round-robin (up to 6 for strength, 5 otherwise).
  const maxSets = input.goal === 'strength' ? 6 : 5;
  guard = 0;
  while (items.length && estimateWorkoutSeconds(items) < targetSec * 0.85 && guard++ < 40) {
    const it = items[guard % items.length];
    if (it.sets < maxSets && it.restSec > 0) it.sets++;
    else if (items.every((x) => x.sets >= maxSets || x.restSec === 0)) break;
  }

  items.forEach((it) => weekUse.set(it.exerciseId, (weekUse.get(it.exerciseId) ?? 0) + 1));
  const focus = [...new Set(items.map((it) => EXERCISES.find((e) => e.id === it.exerciseId)!.muscleGroup))];
  const durationMin = Math.max(5, Math.round(estimateWorkoutSeconds(items) / 60));

  return {
    id,
    name: name ?? tpl.name,
    description: `${GOAL_LABELS[input.goal]} session · ${items.length} exercises · built for your ${input.level} level and available equipment.`,
    level: input.level,
    goals: [input.goal],
    style: tpl.style,
    focus,
    durationMin,
    exercises: items,
    source: 'generated',
  };
}

export function validateInput(input: GeneratorInput): string[] {
  const errors: string[] = [];
  if (!input.days.length) errors.push('Choose at least one workout day.');
  if (input.durationMin < 10 || input.durationMin > 120) errors.push('Workout duration must be between 10 and 120 minutes.');
  return errors;
}

/** Generate a weekly plan. Deterministic for identical inputs + seed. */
export function generatePlan(input: GeneratorInput, seedSalt = 0): WorkoutPlan {
  const errors = validateInput(input);
  if (errors.length) throw new Error(errors.join(' '));
  const days = [...new Set(input.days)].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)); // Monday first
  const split = chooseSplit(input.goal, days.length);
  const seedBase = hashString(JSON.stringify(input)) + seedSalt;
  const weekUse = new Map<string, number>();
  const planId = `plan-${seedBase.toString(36)}`;

  const trainingDays = new Map(days.map((weekday, i) => [weekday, buildSession({
    input, template: split[i], seed: seedBase + i * 7919, weekUse, id: `${planId}-${weekday}`,
    name: `${WEEKDAYS_LONG[weekday]} · ${TEMPLATES[split[i]].name}`,
  })]));

  const order = [1, 2, 3, 4, 5, 6, 0];
  const planDays: PlanDay[] = order.map((weekday) => {
    const w = trainingDays.get(weekday) ?? null;
    return { weekday, label: w ? TEMPLATES[split[days.indexOf(weekday)]].name : 'Rest & recover', workout: w };
  });

  return { id: planId, createdAt: new Date().toISOString(), input: { ...input, days }, days: planDays };
}

/** One-off workout for today. Targets (if any) drive the session, otherwise the goal does. */
export function generateDailyWorkout(input: GeneratorInput, seedSalt = 0): Workout {
  const seed = hashString(JSON.stringify(input)) + seedSalt;
  const id = `daily-${seed.toString(36)}`;
  if (input.targets.length) {
    const cardioOnly = input.targets.every((t) => t === 'cardio');
    const targeted: Template = {
      name: 'Targeted Session',
      style: cardioOnly ? 'cardio' : 'strength',
      slots: [...input.targets, ...input.targets, cardioOnly ? 'full_body' : 'abs'],
    };
    return { ...buildSession({ input, template: targeted, seed, id }), name: 'Your Daily Targeted Workout' };
  }
  const template = chooseSplit(input.goal, 1)[0];
  return { ...buildSession({ input, template, seed, id }), name: `Your Daily ${TEMPLATES[template].name}` };
}
