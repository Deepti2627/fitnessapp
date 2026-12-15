import { describe, expect, it } from 'vitest';
import { QUOTES, RECENT_WINDOW, nextThought, supportingMessage } from './motivation';

describe('daily motivation', () => {
  it('has at least 100 unique thoughts', () => {
    expect(QUOTES.length).toBeGreaterThanOrEqual(100);
    expect(new Set(QUOTES).size).toBe(QUOTES.length);
  });
  it('never repeats the current or recent thoughts', () => {
    let s = nextThought(null, '2026-01-01');
    const seen: number[] = [s.index];
    for (let i = 0; i < 200; i++) {
      const next = nextThought(s, '2026-01-01');
      expect(next.index).not.toBe(s.index);
      expect(seen.slice(-RECENT_WINDOW)).not.toContain(next.index);
      seen.push(next.index);
      s = next;
    }
    expect(s.recent.length).toBeLessThanOrEqual(RECENT_WINDOW);
  });
  it('records the day it was chosen for', () => {
    expect(nextThought(null, '2026-03-04').date).toBe('2026-03-04');
  });
  it('personalises the supporting message', () => {
    expect(supportingMessage({ name: 'Sam', streak: 4, workedOutToday: true, stepsPct: 0 })).toContain('4 days');
    expect(supportingMessage({ name: 'Sam', streak: 0, workedOutToday: false, stepsPct: 0 })).toContain('Sam');
  });
});
