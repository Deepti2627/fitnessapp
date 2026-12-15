import type {
  ClaimedChallenge, DailyActivity, DailyGoals, FoodEntry, MealType, MeasurementEntry, Profile, Settings, WeightEntry, Workout, WorkoutPlan, WorkoutSession, CoachMessage, MotivationState,
} from '@/types';
import { LIBRARY_WORKOUTS } from '@/data/workouts';
import { getExercise } from '@/data/catalog';
import { addDays, toKey } from './date';
import { recommendGoals } from './fitness';
import { sessionXp } from './gamification';
import { estimateWorkoutCalories, estimateWorkoutSeconds, totalSets } from './workoutMath';
import { randInt, seededRandom } from './random';

export interface AppData {
  profile: Profile | null;
  goals: DailyGoals;
  sessions: WorkoutSession[];
  foodEntries: FoodEntry[];
  activity: Record<string, DailyActivity>;
  weights: WeightEntry[];
  measurements: MeasurementEntry[];
  plan: WorkoutPlan | null;
  savedWorkouts: Workout[];
  claimed: ClaimedChallenge[];
  coachMessages: CoachMessage[];
  motivation: MotivationState | null;
  settings: Settings;
  isDemo: boolean;
}

export const DEFAULT_GOALS: DailyGoals = {
  steps: 8000, caloriesBurned: 500, activeMinutes: 30, waterMl: 2500, calorieIntake: 2100, proteinG: 110, carbsG: 240, fatG: 65, workoutsPerWeek: 4,
};

export const DEFAULT_SETTINGS: Settings = { sound: true, reducedMotion: false, themeMode: 'light', accent: 'volt', stepCounter: false, keepAwake: false };

export const emptyData = (): AppData => ({
  profile: null, goals: DEFAULT_GOALS, sessions: [], foodEntries: [], activity: {}, weights: [], measurements: [],
  plan: null, savedWorkouts: [], claimed: [], coachMessages: [], motivation: null, settings: DEFAULT_SETTINGS, isDemo: false,
});

/** Dumbbell/barbell working weights used to make demo PRs believable. */
const DEMO_WEIGHTS: Record<string, number> = {
  'dumbbell-bench-press': 14, 'bent-over-dumbbell-row': 14, 'dumbbell-shoulder-press': 10, 'dumbbell-bicep-curl': 8,
  'overhead-dumbbell-extension': 10, 'goblet-squat': 16, 'romanian-deadlift': 16, 'hammer-curl': 8, 'concentration-curl': 7,
  'tricep-kickback': 6, 'kettlebell-swing': 16,
};

export function buildSession(workout: Workout, completedAt: Date, weightKg: number, rand: () => number, progress = 1): WorkoutSession {
  const exercises = workout.exercises.map((it) => {
    const ex = getExercise(it.exerciseId);
    const base = DEMO_WEIGHTS[it.exerciseId] ?? 0;
    return {
      exerciseId: it.exerciseId,
      sets: Array.from({ length: it.sets }, () => ({
        reps: ex?.mode === 'reps' ? Math.max(1, it.reps + randInt(rand, -2, 1)) : 0,
        weightKg: base ? Math.round((base * (0.85 + 0.2 * progress)) * 2) / 2 : 0,
        durationSec: ex?.mode === 'time' ? it.durationSec : 0,
      })),
    };
  });
  const durationSec = Math.round(estimateWorkoutSeconds(workout.exercises) * (0.9 + rand() * 0.25));
  const sets = totalSets(workout.exercises);
  return {
    id: `demo-${completedAt.getTime().toString(36)}`,
    workoutId: workout.id,
    workoutName: workout.name,
    completedAt: completedAt.toISOString(),
    durationSec,
    calories: estimateWorkoutCalories(workout.exercises, weightKg),
    focus: workout.focus,
    exercises,
    totalSets: sets,
    completedSets: sets,
    xp: sessionXp(durationSec, sets, sets),
  };
}

const MEAL_TEMPLATES: Record<MealType, [string, number][][]> = {
  breakfast: [[['oats-dry', 1], ['milk-toned', 1], ['banana', 1]], [['poha', 1], ['masala-chai-with-sugar', 1]], [['egg-omelette-2-eggs', 1], ['whole-wheat-bread', 2]], [['idli', 1.5], ['curd-dahi', 1]]],
  lunch: [[['roti-whole-wheat-chapati', 3], ['dal-tadka', 1], ['mixed-vegetables-sabzi', 1], ['curd-dahi', 1]], [['white-rice-cooked', 1], ['rajma-curry', 1], ['cucumber-salad', 1]], [['roti-whole-wheat-chapati', 2], ['palak-paneer', 1], ['buttermilk-chaas', 1]]],
  dinner: [[['roti-whole-wheat-chapati', 2], ['chicken-curry', 1], ['cucumber-salad', 1]], [['brown-rice-cooked', 1], ['moong-dal-cooked', 1], ['bhindi-sabzi', 1]], [['phulka-no-ghee', 3], ['paneer-bhurji', 1]]],
  snacks: [[['apple', 1], ['almonds', 1]], [['roasted-chana', 1], ['masala-chai-with-sugar', 1]], [['greek-yogurt', 1]], [['whey-protein', 1], ['banana', 1]]],
};

export function createDemoData(now = new Date()): AppData {
  const rand = seededRandom(20261215);
  const profile: Profile = {
    name: 'Alex', age: 28, heightCm: 172, weightKg: 71.4, targetWeightKg: 68, gender: 'unspecified', goal: 'weight_loss', level: 'intermediate',
    preferredStyles: ['strength', 'hiit'], equipment: ['bodyweight', 'dumbbells', 'resistance_band', 'kettlebell', 'bench'],
    workoutDays: [1, 2, 4, 6], sessionMinutes: 35, createdAt: addDays(now, -90).toISOString(),
  };
  const goals = recommendGoals(profile);
  const rotation = ['dumbbell-upper', 'hiit-inferno', 'leg-day', 'kettlebell-conditioning', 'morning-burn', 'core-crusher', 'arm-sculpt', 'band-total'];
  const sessions: WorkoutSession[] = [];
  const activity: Record<string, DailyActivity> = {};
  const weights: WeightEntry[] = [];
  const foodEntries: FoodEntry[] = [];
  const totalDays = 90;
  let r = 0;

  for (let i = totalDays; i >= 0; i--) {
    const day = addDays(now, -i);
    const key = toKey(day);
    const isToday = i === 0;
    const trainingDay = profile.workoutDays.includes(day.getDay());
    const progress = 1 - i / totalDays;

    // Workouts: most planned days completed, occasional bonus session; consistent last 5 days for a streak.
    const streakWindow = i >= 1 && i <= 5;
    if (!isToday && (streakWindow || (trainingDay && rand() < 0.85) || (!trainingDay && rand() < 0.12))) {
      const workoutId = rotation[r++ % rotation.length];
      const w = LIBRARY_WORKOUTS.find((x) => x.id === workoutId)!;
      const at = new Date(day);
      at.setHours(randInt(rand, 0, 9) < 3 ? 7 : randInt(rand, 17, 20), randInt(rand, 0, 59));
      sessions.push(buildSession(w, at, profile.weightKg, rand, progress));
    }

    activity[key] = isToday
      ? { steps: 4280, waterMl: 1250 }
      : { steps: randInt(rand, 4500, 12500), waterMl: Math.round(randInt(rand, 1500, 3200) / 250) * 250 };

    if (i % 3 === 0 || i < 7) {
      const w = 74.8 - progress * 3.4 + (rand() - 0.5) * 0.6;
      weights.push({ id: `w-${key}`, date: key, weightKg: Math.round(w * 10) / 10 });
    }

    if (i <= 13) {
      const meals: MealType[] = isToday ? ['breakfast', 'lunch'] : ['breakfast', 'lunch', 'dinner', 'snacks'];
      for (const meal of meals) {
        const options = MEAL_TEMPLATES[meal];
        const pick = options[randInt(rand, 0, options.length - 1)];
        pick.forEach(([foodId, quantity], idx) => foodEntries.push({ id: `f-${key}-${meal}-${idx}`, date: key, meal, foodId, quantity }));
      }
    }
  }

  weights[weights.length - 1].weightKg = profile.weightKg;
  const measurements: MeasurementEntry[] = [
    { id: 'm1', date: toKey(addDays(now, -84)), chestCm: 98, waistCm: 88, hipsCm: 100, armsCm: 32, thighsCm: 57 },
    { id: 'm2', date: toKey(addDays(now, -56)), chestCm: 97.5, waistCm: 86.5, hipsCm: 99, armsCm: 32.5, thighsCm: 56.5 },
    { id: 'm3', date: toKey(addDays(now, -28)), chestCm: 97, waistCm: 85, hipsCm: 98, armsCm: 33, thighsCm: 56 },
    { id: 'm4', date: toKey(addDays(now, -2)), chestCm: 96.5, waistCm: 83.5, hipsCm: 97, armsCm: 33.2, thighsCm: 55.5 },
  ];
  const claimed: ClaimedChallenge[] = Array.from({ length: 8 }, (_, k) => ({
    key: `demo-claim-${k}`, challengeId: k % 2 ? 'water-2l' : 'steps-5k', xp: k % 2 ? 30 : 40, claimedAt: addDays(now, -(k * 3 + 2)).toISOString(),
  }));

  return { ...emptyData(), profile, goals, sessions, activity, weights, foodEntries, measurements, claimed, isDemo: true };
}
