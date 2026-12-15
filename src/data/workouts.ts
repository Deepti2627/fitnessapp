import type { Goal, Level, MuscleGroup, Workout, WorkoutExercise, WorkoutStyle } from '@/types';
import { getExercise } from './catalog';
import { estimateWorkoutMinutes } from '@/lib/workoutMath';

/** Build a workout exercise from the library defaults, with optional overrides. */
function we(exerciseId: string, overrides: Partial<Omit<WorkoutExercise, 'exerciseId'>> = {}): WorkoutExercise {
  const ex = getExercise(exerciseId);
  if (!ex) throw new Error(`Unknown exercise: ${exerciseId}`);
  return { exerciseId, sets: ex.sets, reps: ex.reps, durationSec: ex.durationSec, restSec: ex.restSec, ...overrides };
}

function workout(
  id: string, name: string, description: string, level: Level, goals: Goal[], style: WorkoutStyle,
  focus: MuscleGroup[], exercises: WorkoutExercise[],
): Workout {
  return { id, name, description, level, goals, style, focus, exercises, source: 'library', durationMin: estimateWorkoutMinutes(exercises) };
}

export const LIBRARY_WORKOUTS: Workout[] = [
  workout('first-steps', 'First Steps Full Body', 'A gentle, equipment-free introduction to strength training. Perfect for your first week.',
    'beginner', ['general_fitness', 'weight_loss'], 'strength', ['full_body'],
    [we('bodyweight-squat', { sets: 2 }), we('incline-push-up', { sets: 2 }), we('glute-bridge', { sets: 2 }), we('superman-hold', { sets: 2 }), we('dead-bug', { sets: 2 })]),
  workout('morning-burn', 'Morning Fat Burn', 'Short, high-energy bodyweight circuit to get your heart rate up before breakfast.',
    'beginner', ['weight_loss', 'endurance'], 'hiit', ['cardio', 'full_body'],
    [we('jumping-jacks'), we('bodyweight-squat', { restSec: 20 }), we('high-knees'), we('inchworm', { restSec: 20 }), we('plank', { durationSec: 30 })]),
  workout('core-crusher', 'Core Crusher', 'Ten-minute abs routine to build a strong, stable midsection.',
    'beginner', ['general_fitness'], 'circuit', ['abs'],
    [we('crunch'), we('bicycle-crunch'), we('dead-bug'), we('plank'), we('side-plank', { sets: 2 })]),
  workout('dumbbell-upper', 'Dumbbell Upper Body', 'Build your chest, back, shoulders and arms with a single pair of dumbbells.',
    'intermediate', ['muscle_building', 'general_fitness'], 'strength', ['chest', 'back', 'shoulders'],
    [we('dumbbell-bench-press'), we('bent-over-dumbbell-row'), we('dumbbell-shoulder-press'), we('dumbbell-bicep-curl'), we('overhead-dumbbell-extension')]),
  workout('leg-day', 'Leg Day Builder', 'Squats, hinges and lunges for stronger, more powerful legs.',
    'intermediate', ['muscle_building', 'strength'], 'strength', ['legs'],
    [we('goblet-squat'), we('romanian-deadlift'), we('walking-lunge'), we('glute-bridge'), we('calf-raise')]),
  workout('hiit-inferno', 'HIIT Inferno', 'Interval session alternating explosive moves with short recoveries. Expect to sweat.',
    'intermediate', ['weight_loss', 'endurance'], 'hiit', ['cardio', 'full_body'],
    [we('burpee'), we('mountain-climbers'), we('jump-squat'), we('skater-jumps'), we('high-knees')]),
  workout('arm-sculpt', 'Arm Sculpt', 'Focused biceps and triceps session with dumbbells and bodyweight.',
    'beginner', ['muscle_building'], 'strength', ['biceps', 'triceps'],
    [we('dumbbell-bicep-curl'), we('bench-dip'), we('hammer-curl'), we('overhead-dumbbell-extension'), we('concentration-curl'), we('tricep-kickback')]),
  workout('band-total', 'Resistance Band Total Body', 'Full-body strength session using only a resistance band. Great for travel.',
    'beginner', ['general_fitness', 'muscle_building'], 'strength', ['full_body'],
    [we('band-chest-press'), we('band-pull-apart'), we('band-overhead-press'), we('band-bicep-curl'), we('band-tricep-pushdown'), we('bodyweight-squat')]),
  workout('kettlebell-conditioning', 'Kettlebell Conditioning', 'Swings, squats and carries for power and conditioning.',
    'intermediate', ['endurance', 'weight_loss'], 'circuit', ['full_body'],
    [we('kettlebell-swing'), we('goblet-squat'), we('bear-crawl'), we('russian-twist'), we('mountain-climbers')]),
  workout('strength-foundations', 'Barbell Strength Foundations', 'Classic 5×5 compound lifts for raw strength. Use a spotter.',
    'advanced', ['strength'], 'strength', ['full_body', 'legs', 'chest', 'back'],
    [we('barbell-back-squat'), we('barbell-bench-press'), we('barbell-deadlift', { sets: 3 })]),
  workout('pull-power', 'Pull Power', 'Advanced back and biceps session built around pull-ups and chin-ups.',
    'advanced', ['strength', 'muscle_building'], 'strength', ['back', 'biceps'],
    [we('pull-up'), we('bent-over-dumbbell-row'), we('chin-up', { sets: 3 }), we('hanging-leg-raise'), we('barbell-curl')]),
  workout('athlete-engine', 'Athlete Engine', 'Advanced conditioning: sprints, man makers and jump rope.',
    'advanced', ['endurance', 'weight_loss'], 'hiit', ['cardio', 'full_body'],
    [we('jump-rope'), we('man-maker'), we('sprint-intervals', { sets: 4 }), we('burpee'), we('plank')]),
  workout('active-recovery', 'Active Recovery Walk', 'Low-intensity walking and mobility to aid recovery on rest days.',
    'beginner', ['general_fitness', 'endurance', 'weight_loss'], 'mobility', ['cardio'],
    [we('brisk-walk'), we('inchworm', { sets: 2 }), we('glute-bridge', { sets: 2 }), we('dead-bug', { sets: 2 })]),
];
