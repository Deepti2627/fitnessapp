export type Goal = 'weight_loss' | 'muscle_building' | 'strength' | 'general_fitness' | 'endurance';
export type Level = 'beginner' | 'intermediate' | 'advanced';
export type MuscleGroup =
  | 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps'
  | 'legs' | 'abs' | 'full_body' | 'cardio';
export type Equipment =
  | 'bodyweight' | 'dumbbells' | 'barbell' | 'kettlebell'
  | 'resistance_band' | 'pull_up_bar' | 'bench' | 'machine';
export type Gender = 'female' | 'male' | 'other' | 'unspecified';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks';
export type WorkoutStyle = 'strength' | 'hiit' | 'cardio' | 'mobility' | 'circuit';

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  secondary: MuscleGroup[];
  difficulty: Level;
  equipment: Equipment[];
  /** 'reps' = count repetitions, 'time' = hold/perform for durationSec */
  mode: 'reps' | 'time';
  sets: number;
  reps: number;
  durationSec: number;
  restSec: number;
  /** approximate kcal burned per set for a ~70 kg person */
  caloriesPerSet: number;
  instructions: string[];
  tips: string[];
}

export interface WorkoutExercise {
  exerciseId: string;
  sets: number;
  reps: number;
  durationSec: number;
  restSec: number;
}

export interface Workout {
  id: string;
  name: string;
  description: string;
  level: Level;
  goals: Goal[];
  style: WorkoutStyle;
  focus: MuscleGroup[];
  durationMin: number;
  exercises: WorkoutExercise[];
  source: 'library' | 'generated';
}

export interface SetLog {
  reps: number;
  weightKg: number;
  durationSec: number;
}

export interface ExerciseLog {
  exerciseId: string;
  sets: SetLog[];
}

export interface WorkoutSession {
  id: string;
  workoutId: string;
  workoutName: string;
  /** ISO timestamp of completion */
  completedAt: string;
  durationSec: number;
  calories: number;
  focus: MuscleGroup[];
  exercises: ExerciseLog[];
  totalSets: number;
  completedSets: number;
  xp: number;
}

export interface FoodItem {
  id: string;
  name: string;
  category: string;
  serving: string;
  servingGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface FoodEntry {
  id: string;
  date: string; // YYYY-MM-DD
  meal: MealType;
  foodId: string;
  quantity: number; // servings
}

export interface DailyActivity {
  steps: number;
  waterMl: number;
}

export interface WeightEntry {
  id: string;
  date: string;
  weightKg: number;
}

export interface MeasurementEntry {
  id: string;
  date: string;
  chestCm?: number;
  waistCm?: number;
  hipsCm?: number;
  armsCm?: number;
  thighsCm?: number;
}

export interface DailyGoals {
  steps: number;
  caloriesBurned: number;
  activeMinutes: number;
  waterMl: number;
  calorieIntake: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  workoutsPerWeek: number;
}

export interface Profile {
  name: string;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg?: number;
  gender: Gender;
  goal: Goal;
  level: Level;
  preferredStyles: WorkoutStyle[];
  equipment: Equipment[];
  /** 0 = Sunday … 6 = Saturday */
  workoutDays: number[];
  sessionMinutes: number;
  createdAt: string;
}

export interface GeneratorInput {
  goal: Goal;
  level: Level;
  equipment: Equipment[];
  durationMin: number;
  days: number[];
  targets: MuscleGroup[];
}

export interface PlanDay {
  weekday: number;
  label: string;
  workout: Workout | null;
}

export interface WorkoutPlan {
  id: string;
  createdAt: string;
  input: GeneratorInput;
  days: PlanDay[];
}

export interface ClaimedChallenge {
  key: string;
  challengeId: string;
  xp: number;
  claimedAt: string;
}

export interface Settings {
  sound: boolean;
  reducedMotion: boolean;
  themeMode: 'light' | 'dark' | 'system';
  accent: 'volt' | 'ocean' | 'royal' | 'rose' | 'ember' | 'violet';
  /** Count steps with the phone's motion sensor while the app is open. */
  stepCounter: boolean;
  /** Keep the screen on while the step counter runs. */
  keepAwake: boolean;
}

export interface MotivationState {
  /** Day the current thought was chosen for (YYYY-MM-DD) */
  date: string;
  /** Index into the local motivation dataset */
  index: number;
  /** Recently shown indexes, newest last, to avoid repeats */
  recent: number[];
}

export interface CoachMessage {
  id: string;
  role: 'user' | 'coach';
  text: string;
  createdAt: string;
  links?: { label: string; to: string }[];
  suggestions?: string[];
}
