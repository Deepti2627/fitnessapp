import type { Exercise, MuscleGroup, Profile, WorkoutPlan, WorkoutSession } from '@/types';
import { EXERCISES, MUSCLE_LABELS, levelRank } from '@/data/catalog';
import { FALLBACK_SUGGESTIONS, KNOWLEDGE_BASE, MOTIVATION } from '@/data/coachKnowledge';
import { LIBRARY_WORKOUTS } from '@/data/workouts';
import { addDays, isoToKey, toKey } from './date';
import { currentStreak } from './stats';
import { canDoWorkout, recommendToday } from './recommendation';
import { isAvailable } from './workoutGenerator';

export interface CoachContext {
  profile: Profile;
  sessions: WorkoutSession[];
  plan: WorkoutPlan | null;
  now?: Date;
  random?: () => number;
}

export interface CoachReply {
  text: string;
  intent: string;
  links?: { label: string; to: string }[];
  suggestions?: string[];
}

/* ---------- Text normalisation ---------- */

const stem = (w: string) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/push[\s-]?ups?/g, 'push up')
    .replace(/pull[\s-]?ups?/g, 'pull up')
    .replace(/chin[\s-]?ups?/g, 'chin up')
    .replace(/sit[\s-]?ups?/g, 'crunch')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map(stem)
    .join(' ');
}

const has = (norm: string, phrase: string) => ` ${norm} `.includes(` ${normalize(phrase)} `);
const hasAny = (norm: string, phrases: string[]) => phrases.some((p) => has(norm, p));

/* ---------- Entity extraction ---------- */

export function findExercise(norm: string): Exercise | undefined {
  const full = EXERCISES
    .filter((ex) => has(norm, ex.name))
    .sort((a, b) => b.name.length - a.name.length);
  if (full.length) return full[0];
  // Fall back to the head noun, e.g. "squat" -> easiest squat variation.
  const byHead = EXERCISES
    .filter((ex) => {
      const words = normalize(ex.name).split(' ');
      const head = words[words.length - 1];
      return head.length > 2 && has(norm, head) && !['raise', 'press', 'hold'].includes(head);
    })
    .sort((a, b) => levelRank(a.difficulty) - levelRank(b.difficulty) || a.name.length - b.name.length);
  return byHead[0];
}

const GROUP_ALIASES: Record<MuscleGroup, string[]> = {
  chest: ['chest', 'pec', 'pecs'], back: ['back', 'lats', 'lat'], shoulders: ['shoulder', 'shoulders', 'delts'],
  biceps: ['bicep', 'biceps'], triceps: ['tricep', 'triceps'], legs: ['leg', 'legs', 'glute', 'glutes', 'quad', 'quads', 'hamstring', 'thigh', 'thighs'],
  abs: ['abs', 'core', 'stomach'], full_body: ['full body', 'whole body', 'total body'], cardio: ['cardio', 'running', 'conditioning'],
};

export function findMuscleGroup(norm: string): MuscleGroup | undefined {
  return (Object.keys(GROUP_ALIASES) as MuscleGroup[]).find((g) => hasAny(norm, GROUP_ALIASES[g]));
}

/* ---------- Intent handlers ---------- */

function techniqueReply(ex: Exercise): CoachReply {
  const steps = ex.instructions.map((s, i) => `${i + 1}. ${s}`).join('\n');
  const tips = ex.tips.length ? `\n\nCoach tips: ${ex.tips.join(' ')}` : '';
  const dose = ex.mode === 'time' ? `${ex.sets} × ${ex.durationSec}s` : `${ex.sets} × ${ex.reps} reps`;
  return {
    intent: 'technique',
    text: `**${ex.name}** (${MUSCLE_LABELS[ex.muscleGroup]}, ${ex.difficulty})\n\n${steps}${tips}\n\nA good starting dose: ${dose}, ${ex.restSec}s rest.`,
    links: [{ label: `Open ${ex.name}`, to: `/exercises?focus=${ex.id}` }],
    suggestions: [`Suggest a ${MUSCLE_LABELS[ex.muscleGroup].toLowerCase()} workout`, 'Should I rest today?'],
  };
}

function restReply(ctx: CoachContext): CoachReply {
  const now = ctx.now ?? new Date();
  const streak = currentStreak(ctx.sessions, now);
  const keys = new Set(ctx.sessions.map((s) => isoToKey(s.completedAt)));
  const last3 = [0, 1, 2].filter((d) => keys.has(toKey(addDays(now, -d)))).length;
  const doneToday = keys.has(toKey(now));
  const daysSince = (() => {
    for (let d = 0; d < 60; d++) if (keys.has(toKey(addDays(now, -d)))) return d;
    return Infinity;
  })();

  if (doneToday) return { intent: 'rest', text: 'You\'ve already trained today, so recovery is your job now: eat well, hydrate and sleep. If you feel like moving, a gentle walk is perfect.', suggestions: ['How much protein do I need?'] };
  if (streak >= 5 || last3 >= 3) {
    return { intent: 'rest', text: `You've trained ${streak >= 5 ? `${streak} days in a row` : '3 days straight'}. Nice work! I'd recommend a rest or active-recovery day today so your muscles can adapt. Try a brisk walk and some mobility.`,
      links: [{ label: 'Active Recovery Walk', to: '/workouts/active-recovery' }] };
  }
  if (daysSince >= 3) {
    return { intent: 'rest', text: daysSince === Infinity ? 'You haven\'t logged a workout yet, so you\'re fully rested! Today is a great day to start.' : `It's been ${daysSince} days since your last workout, so you're well rested. Today is a good day to train.`,
      suggestions: ['Suggest a workout'] };
  }
  return { intent: 'rest', text: 'Your recent training load looks balanced. Train today if you feel good, ideally a muscle group you didn\'t hit yesterday. Take a rest day if you feel sore, tired or slept badly.', suggestions: ['Suggest a workout'] };
}

function suggestReply(norm: string, ctx: CoachContext): CoachReply {
  const { profile } = ctx;
  const group = findMuscleGroup(norm);
  if (group) {
    const picks = EXERCISES.filter((ex) => ex.muscleGroup === group && isAvailable(ex, profile.equipment, profile.level)).slice(0, 5);
    if (!picks.length) return { intent: 'suggest', text: `I couldn't find ${MUSCLE_LABELS[group].toLowerCase()} exercises for your level and equipment. Try adding equipment in your profile.`, links: [{ label: 'Edit profile', to: '/profile' }] };
    const list = picks.map((ex) => `• ${ex.name}: ${ex.mode === 'time' ? `${ex.sets} × ${ex.durationSec}s` : `${ex.sets} × ${ex.reps}`}`).join('\n');
    return { intent: 'suggest', text: `Here's a ${MUSCLE_LABELS[group].toLowerCase()} session for your ${profile.level} level with your equipment:\n\n${list}\n\nRest 45–90 seconds between sets.`,
      links: [{ label: `Browse ${MUSCLE_LABELS[group]} exercises`, to: `/exercises?muscle=${group}` }, { label: 'Generate a targeted workout', to: '/workouts?tab=generator' }] };
  }
  if (hasAny(norm, ['beginner', 'easy', 'new'])) {
    const w = LIBRARY_WORKOUTS.find((x) => x.id === 'first-steps')!;
    return { intent: 'suggest', text: `Try **${w.name}** (${w.durationMin} min, no equipment). It covers squats, incline push-ups, glute bridges, supermans and dead bugs: the perfect foundation. Do it 2–3 times a week with a rest day between sessions.`,
      links: [{ label: 'Start First Steps', to: `/workouts/${w.id}` }] };
  }
  if (hasAny(norm, ['quick', 'short', 'fast', '10 minute', '15 minute', 'no time'])) {
    const w = [...LIBRARY_WORKOUTS].filter((x) => canDoWorkout(x, profile)).sort((a, b) => a.durationMin - b.durationMin)[0];
    return { intent: 'suggest', text: `Short on time? **${w.name}** takes about ${w.durationMin} minutes. ${w.description}`, links: [{ label: `Open ${w.name}`, to: `/workouts/${w.id}` }] };
  }
  if (hasAny(norm, ['fat', 'burn', 'weight loss', 'lose'])) {
    const w = LIBRARY_WORKOUTS.find((x) => x.id === (profile.level === 'beginner' ? 'morning-burn' : 'hiit-inferno'))!;
    return { intent: 'suggest', text: `For burning calories, try **${w.name}** (${w.durationMin} min). ${w.description}`, links: [{ label: `Open ${w.name}`, to: `/workouts/${w.id}` }] };
  }
  const rec = recommendToday(profile, ctx.sessions, ctx.plan, ctx.now);
  return { intent: 'suggest', text: `My pick for today: **${rec.workout.name}** (${rec.workout.durationMin} min). ${rec.reason}`,
    links: [{ label: 'View workout', to: `/workouts/${rec.workout.id}` }], suggestions: ['Suggest a quick workout', 'Suggest a leg workout'] };
}

/* ---------- Main entry ---------- */

export function coachRespond(message: string, ctx: CoachContext): CoachReply {
  const norm = normalize(message);
  const rand = ctx.random ?? Math.random;
  if (!norm) return { intent: 'empty', text: 'Type a question about workouts, exercises, nutrition or recovery and I\'ll do my best to help.', suggestions: FALLBACK_SUGGESTIONS };

  if (/^(hi|hello|hey|hii|namaste|yo|good (morning|afternoon|evening))\b/.test(norm) && norm.split(' ').length <= 4) {
    return { intent: 'greeting', text: `Hey ${ctx.profile.name}. I'm your rule-based FitTrack Coach. Ask me for a workout, exercise technique, rest-day advice or a bit of motivation.`, suggestions: FALLBACK_SUGGESTIONS };
  }
  if (/\b(thank|thanks|thx|cheers)\b/.test(norm)) {
    return { intent: 'thanks', text: 'Any time. Keep showing up.', suggestions: ['Motivate me', 'Suggest a workout'] };
  }
  if (hasAny(norm, ['motivate me', 'motivation', 'inspire me', 'quote', 'pump me up', 'feeling lazy', 'i am lazy', 'no motivation'])) {
    const streak = currentStreak(ctx.sessions, ctx.now);
    const quote = MOTIVATION[Math.floor(rand() * MOTIVATION.length)];
    const extra = streak > 0 ? ` You're on a ${streak}-day streak. Don't break the chain!` : ' Start a new streak today, even 10 minutes counts.';
    return { intent: 'motivation', text: `"${quote}"${extra}`, suggestions: ['Suggest a quick workout', 'Motivate me'] };
  }
  if (hasAny(norm, ['should i rest', 'rest today', 'take a rest', 'day off today', 'should i train', 'should i workout', 'should i work out', 'train today', 'workout today'])) {
    return restReply(ctx);
  }

  const exercise = findExercise(norm);
  const asksTechnique = hasAny(norm, ['how do i', 'how to', 'how do you', 'form', 'technique', 'explain', 'proper', 'correct', 'instruction', 'what is a', 'tip']);
  if (exercise && (asksTechnique || norm.split(' ').length <= 3)) return techniqueReply(exercise);

  const asksSuggestion = hasAny(norm, ['suggest', 'recommend', 'give me', 'what should i do', 'plan for', 'routine', 'workout for', 'exercise for', 'exercises for', 'workout idea', 'what workout']);
  if (asksSuggestion) return suggestReply(norm, ctx);

  // Knowledge base: weighted keyword matching.
  const scored = KNOWLEDGE_BASE.map((entry) => ({
    entry,
    score: entry.keywords.reduce((s, k) => (has(norm, k) ? s + normalize(k).split(' ').length * 2 : s), 0),
  })).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);

  if (scored.length) {
    const { entry } = scored[0];
    return { intent: `kb:${entry.id}`, text: entry.answer, links: entry.links, suggestions: entry.suggestions };
  }
  if (exercise) return techniqueReply(exercise);
  const group = findMuscleGroup(norm);
  if (group) return suggestReply(norm, ctx);

  return {
    intent: 'fallback',
    text: 'I\'m not sure about that one. I\'m a rule-based assistant with a fixed knowledge base. Try asking about workouts, a specific exercise (e.g. "how to do a lunge"), protein, rest days, hydration, sleep or motivation.',
    suggestions: FALLBACK_SUGGESTIONS,
  };
}
