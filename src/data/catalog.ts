import exercisesJson from './exercises.json';
import foodsJson from './foods.json';
import type { Equipment, Exercise, FoodItem, Goal, Level, MealType, MuscleGroup, WorkoutStyle } from '@/types';

export const EXERCISES = exercisesJson as Exercise[];
export const FOODS = foodsJson as FoodItem[];

const exerciseMap = new Map(EXERCISES.map((e) => [e.id, e]));
const foodMap = new Map(FOODS.map((f) => [f.id, f]));

export const getExercise = (id: string): Exercise | undefined => exerciseMap.get(id);
export const getFood = (id: string): FoodItem | undefined => foodMap.get(id);

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: 'Chest', back: 'Back', shoulders: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps',
  legs: 'Legs', abs: 'Abs', full_body: 'Full body', cardio: 'Cardio',
};
export const MUSCLE_GROUPS = Object.keys(MUSCLE_LABELS) as MuscleGroup[];

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  bodyweight: 'Bodyweight', dumbbells: 'Dumbbells', barbell: 'Barbell', kettlebell: 'Kettlebell',
  resistance_band: 'Resistance band', pull_up_bar: 'Pull-up bar', bench: 'Bench', machine: 'Gym machines',
};
export const EQUIPMENT_LIST = Object.keys(EQUIPMENT_LABELS) as Equipment[];

export const LEVEL_LABELS: Record<Level, string> = {
  beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced',
};
export const LEVELS = Object.keys(LEVEL_LABELS) as Level[];
export const levelRank = (l: Level) => LEVELS.indexOf(l);

export const GOAL_LABELS: Record<Goal, string> = {
  weight_loss: 'Weight loss', muscle_building: 'Muscle building', strength: 'Strength',
  general_fitness: 'General fitness', endurance: 'Endurance',
};
export const GOALS = Object.keys(GOAL_LABELS) as Goal[];

export const STYLE_LABELS: Record<WorkoutStyle, string> = {
  strength: 'Strength', hiit: 'HIIT', cardio: 'Cardio', mobility: 'Mobility', circuit: 'Circuit',
};
export const STYLES = Object.keys(STYLE_LABELS) as WorkoutStyle[];

export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snacks: 'Snacks',
};
export const MEALS = Object.keys(MEAL_LABELS) as MealType[];

export const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
