import type { SetLog, Workout } from '@/types';

export interface PlayerState {
  status: 'ready' | 'active' | 'finished';
  phase: 'work' | 'rest';
  index: number; // current exercise
  setIdx: number; // next set to perform for the current exercise
  logs: Record<string, SetLog[]>;
  paused: boolean;
  restSec: number; // length of the current rest
}

export type PlayerAction =
  | { type: 'START' }
  | { type: 'LOG_SET'; log: SetLog }
  | { type: 'REST_DONE' }
  | { type: 'ADD_REST'; sec: number }
  | { type: 'GOTO'; index: number }
  | { type: 'TOGGLE_PAUSE' }
  | { type: 'FINISH' };

export const initialPlayerState: PlayerState = { status: 'ready', phase: 'work', index: 0, setIdx: 0, logs: {}, paused: false, restSec: 0 };

export const MIN_TRANSITION_REST = 20;

export function createPlayerReducer(workout: Workout) {
  const items = workout.exercises;
  return function reducer(state: PlayerState, action: PlayerAction): PlayerState {
    switch (action.type) {
      case 'START':
        return state.status === 'ready' ? { ...state, status: 'active', paused: false } : state;
      case 'TOGGLE_PAUSE':
        return state.status === 'active' ? { ...state, paused: !state.paused } : state;
      case 'LOG_SET': {
        if (state.status !== 'active') return state;
        const item = items[state.index];
        const prev = state.logs[item.exerciseId] ?? [];
        const logs = { ...state.logs, [item.exerciseId]: [...prev, action.log] };
        const done = prev.length + 1;
        if (done < item.sets) {
          return { ...state, logs, setIdx: done, phase: item.restSec > 0 ? 'rest' : 'work', restSec: item.restSec };
        }
        // Move on to the next exercise that still has sets remaining.
        const nextIndex = items.findIndex((it, i) => i > state.index && (logs[it.exerciseId]?.length ?? 0) < it.sets);
        if (nextIndex === -1) return { ...state, logs, setIdx: done, phase: 'work' };
        const rest = Math.max(item.restSec, MIN_TRANSITION_REST);
        return { ...state, logs, index: nextIndex, setIdx: logs[items[nextIndex].exerciseId]?.length ?? 0, phase: 'rest', restSec: rest };
      }
      case 'REST_DONE':
        return state.phase === 'rest' ? { ...state, phase: 'work' } : state;
      case 'ADD_REST':
        return { ...state, restSec: state.restSec + action.sec };
      case 'GOTO': {
        if (action.index < 0 || action.index >= items.length) return state;
        const it = items[action.index];
        return { ...state, index: action.index, setIdx: state.logs[it.exerciseId]?.length ?? 0, phase: 'work' };
      }
      case 'FINISH':
        return { ...state, status: 'finished', paused: true };
      default:
        return state;
    }
  };
}

export function completedSetCount(state: PlayerState): number {
  return Object.values(state.logs).reduce((s, l) => s + l.length, 0);
}

export function allSetsDone(state: PlayerState, workout: Workout): boolean {
  return workout.exercises.every((it) => (state.logs[it.exerciseId]?.length ?? 0) >= it.sets);
}
