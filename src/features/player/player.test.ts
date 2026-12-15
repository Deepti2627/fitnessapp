import { describe, expect, it } from 'vitest';
import { LIBRARY_WORKOUTS } from '@/data/workouts';
import { allSetsDone, completedSetCount, createPlayerReducer, initialPlayerState, type PlayerState } from './playerReducer';
import { sessionFromPlayer } from './buildSession';

const workout = LIBRARY_WORKOUTS.find((w) => w.id === 'core-crusher')!;
const reducer = createPlayerReducer(workout);
const log = { reps: 10, weightKg: 0, durationSec: 0 };

describe('workout player reducer', () => {
  it('walks through every set with rests and reaches completion', () => {
    let s: PlayerState = reducer(initialPlayerState, { type: 'START' });
    expect(s.status).toBe('active');
    let guard = 0;
    while (!allSetsDone(s, workout) && guard++ < 100) {
      s = reducer(s, { type: 'LOG_SET', log });
      if (s.phase === 'rest') s = reducer(s, { type: 'REST_DONE' });
    }
    expect(allSetsDone(s, workout)).toBe(true);
    expect(completedSetCount(s)).toBe(workout.exercises.reduce((a, e) => a + e.sets, 0));
    const session = sessionFromPlayer(workout, reducer(s, { type: 'FINISH' }), 900, 70);
    expect(session.completedSets).toBe(session.totalSets);
    expect(session.xp).toBeGreaterThan(50);
  });
  it('supports jumping between exercises', () => {
    let s = reducer(initialPlayerState, { type: 'START' });
    s = reducer(s, { type: 'GOTO', index: 2 });
    expect(s.index).toBe(2);
    s = reducer(s, { type: 'GOTO', index: -1 });
    expect(s.index).toBe(2);
    s = reducer(s, { type: 'GOTO', index: 0 });
    expect(s.index).toBe(0);
  });
  it('ignores set logs before starting and handles pause', () => {
    expect(reducer(initialPlayerState, { type: 'LOG_SET', log })).toBe(initialPlayerState);
    let s = reducer(initialPlayerState, { type: 'START' });
    s = reducer(s, { type: 'TOGGLE_PAUSE' });
    expect(s.paused).toBe(true);
  });
  it('partial workouts only count completed sets', () => {
    let s = reducer(initialPlayerState, { type: 'START' });
    s = reducer(s, { type: 'LOG_SET', log });
    const session = sessionFromPlayer(workout, s, 120, 70);
    expect(session.completedSets).toBe(1);
    expect(session.exercises).toHaveLength(1);
  });
});
