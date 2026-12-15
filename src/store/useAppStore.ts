import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Workout, DailyGoals, FoodEntry, MealType, MeasurementEntry, Profile, Settings, WorkoutPlan, WorkoutSession, CoachMessage } from '@/types';
import { type AppData, DEFAULT_SETTINGS, createDemoData, emptyData } from '@/lib/demoData';
import { nextThought } from '@/lib/motivation';
import { uid } from '@/lib/id';
import { todayKey } from '@/lib/date';

export const STORAGE_KEY = 'fittrack:v1';
const MAX_COACH_MESSAGES = 60;

interface Actions {
  completeOnboarding: (profile: Profile, goals: DailyGoals) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  updateGoals: (patch: Partial<DailyGoals>) => void;
  updateSettings: (patch: Partial<Settings>) => void;

  addSession: (session: WorkoutSession) => void;
  deleteSession: (id: string) => void;

  addFood: (entry: Omit<FoodEntry, 'id'>) => void;
  updateFood: (id: string, patch: Partial<Pick<FoodEntry, 'quantity' | 'meal'>>) => void;
  removeFood: (id: string) => void;

  addWater: (date: string, ml: number) => void;
  addSteps: (date: string, steps: number) => void;
  setSteps: (date: string, steps: number) => void;

  logWeight: (date: string, weightKg: number) => void;
  removeWeight: (id: string) => void;
  addMeasurement: (entry: Omit<MeasurementEntry, 'id'>) => void;
  removeMeasurement: (id: string) => void;

  setPlan: (plan: WorkoutPlan | null) => void;
  saveWorkout: (workout: Workout) => void;
  removeSavedWorkout: (id: string) => void;
  claimChallenge: (key: string, challengeId: string, xp: number) => void;

  addCoachMessages: (messages: CoachMessage[]) => void;
  clearCoach: () => void;

  /** Ensure today's motivational thought exists; `fresh` forces a new one. */
  refreshMotivation: (today: string, fresh?: boolean) => void;

  loadDemo: () => void;
  resetAll: () => void;
  importData: (data: unknown) => void;
}

export type AppState = AppData & Actions;

const clampQty = (q: number) => Math.min(20, Math.max(0.25, Math.round(q * 4) / 4));

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...emptyData(),

      completeOnboarding: (profile, goals) => set((s) => ({
        profile, goals, isDemo: false,
        weights: s.weights.length ? s.weights : [{ id: uid('w-'), date: todayKey(), weightKg: profile.weightKg }],
      })),
      updateProfile: (patch) => set((s) => (s.profile ? { profile: { ...s.profile, ...patch } } : {})),
      updateGoals: (patch) => set((s) => ({ goals: { ...s.goals, ...patch } })),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

      addSession: (session) => set((s) => ({ sessions: [...s.sessions, session] })),
      deleteSession: (id) => set((s) => ({ sessions: s.sessions.filter((x) => x.id !== id) })),

      addFood: (entry) => set((s) => ({ foodEntries: [...s.foodEntries, { ...entry, quantity: clampQty(entry.quantity), id: uid('f-') }] })),
      updateFood: (id, patch) => set((s) => ({
        foodEntries: s.foodEntries.map((e) => (e.id === id ? { ...e, ...patch, quantity: clampQty(patch.quantity ?? e.quantity) } : e)),
      })),
      removeFood: (id) => set((s) => ({ foodEntries: s.foodEntries.filter((e) => e.id !== id) })),

      addWater: (date, ml) => set((s) => {
        const cur = s.activity[date] ?? { steps: 0, waterMl: 0 };
        return { activity: { ...s.activity, [date]: { ...cur, waterMl: Math.min(10000, Math.max(0, cur.waterMl + ml)) } } };
      }),
      addSteps: (date, steps) => set((s) => {
        const cur = s.activity[date] ?? { steps: 0, waterMl: 0 };
        return { activity: { ...s.activity, [date]: { ...cur, steps: Math.min(100000, Math.max(0, cur.steps + steps)) } } };
      }),
      setSteps: (date, steps) => set((s) => {
        const cur = s.activity[date] ?? { steps: 0, waterMl: 0 };
        return { activity: { ...s.activity, [date]: { ...cur, steps: Math.min(100000, Math.max(0, Math.round(steps))) } } };
      }),

      logWeight: (date, weightKg) => set((s) => {
        const rest = s.weights.filter((w) => w.date !== date);
        const weights = [...rest, { id: uid('w-'), date, weightKg }].sort((a, b) => a.date.localeCompare(b.date));
        const latest = weights[weights.length - 1];
        return { weights, profile: s.profile ? { ...s.profile, weightKg: latest.weightKg } : s.profile };
      }),
      removeWeight: (id) => set((s) => ({ weights: s.weights.filter((w) => w.id !== id) })),
      addMeasurement: (entry) => set((s) => ({
        measurements: [...s.measurements.filter((m) => m.date !== entry.date), { ...entry, id: uid('m-') }].sort((a, b) => a.date.localeCompare(b.date)),
      })),
      removeMeasurement: (id) => set((s) => ({ measurements: s.measurements.filter((m) => m.id !== id) })),

      setPlan: (plan) => set({ plan }),
      saveWorkout: (workout) => set((s) => ({ savedWorkouts: [workout, ...s.savedWorkouts.filter((w) => w.id !== workout.id)].slice(0, 20) })),
      removeSavedWorkout: (id) => set((s) => ({ savedWorkouts: s.savedWorkouts.filter((w) => w.id !== id) })),
      claimChallenge: (key, challengeId, xp) => {
        if (get().claimed.some((c) => c.key === key)) return;
        set((s) => ({ claimed: [...s.claimed, { key, challengeId, xp, claimedAt: new Date().toISOString() }] }));
      },

      addCoachMessages: (messages) => set((s) => ({ coachMessages: [...s.coachMessages, ...messages].slice(-MAX_COACH_MESSAGES) })),
      clearCoach: () => set({ coachMessages: [] }),

      refreshMotivation: (today, fresh = false) => {
        const cur = get().motivation;
        if (!fresh && cur?.date === today) return;
        set({ motivation: nextThought(cur, today) });
      },

      loadDemo: () => set({ ...createDemoData(), settings: get().settings, motivation: get().motivation }),
      resetAll: () => set({ ...emptyData(), settings: get().settings }),
      importData: (data) => {
        if (!data || typeof data !== 'object') throw new Error('File does not contain FitTrack data.');
        const d = data as Partial<AppData>;
        if (!('sessions' in d) || !Array.isArray(d.sessions) || !('goals' in d)) throw new Error('This file is not a valid FitTrack backup.');
        set({ ...emptyData(), ...d, settings: { ...DEFAULT_SETTINGS, ...d.settings } });
      },
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Fill in fields added in later releases so existing saved data keeps working.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppData>;
        return { ...current, ...p, motivation: p.motivation ?? null, settings: { ...DEFAULT_SETTINGS, ...p.settings } };
      },
      partialize: (s) => {
        const { profile, goals, sessions, foodEntries, activity, weights, measurements, plan, savedWorkouts, claimed, coachMessages, motivation, settings, isDemo } = s;
        return { profile, goals, sessions, foodEntries, activity, weights, measurements, plan, savedWorkouts, claimed, coachMessages, motivation, settings, isDemo };
      },
    },
  ),
);

export const exportData = (): AppData => {
  const s = useAppStore.getState();
  const { profile, goals, sessions, foodEntries, activity, weights, measurements, plan, savedWorkouts, claimed, coachMessages, motivation, settings, isDemo } = s;
  return { profile, goals, sessions, foodEntries, activity, weights, measurements, plan, savedWorkouts, claimed, coachMessages, motivation, settings, isDemo };
};

export type { MealType };
