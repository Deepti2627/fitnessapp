import { describe, expect, it } from 'vitest';
import { StepDetector } from './stepDetector';
import { seededRandom } from './random';

const HZ = 60;
const G = 9.81;

/** Simulated walk: a vertical bounce at `cadence` steps per second plus sensor noise. */
function walk(detector: StepDetector, seconds: number, cadence = 1.9, amp = 3, start = 0, noise = 0.25) {
  const rnd = seededRandom(7);
  let total = 0;
  for (let i = 0; i < seconds * HZ; i++) {
    const t = start + (i * 1000) / HZ;
    const bounce = amp * Math.sin((2 * Math.PI * cadence * t) / 1000);
    const n = () => (rnd() - 0.5) * 2 * noise;
    total += detector.push({ t, x: 0.4 + n(), y: G + bounce + n(), z: 0.8 + n() });
  }
  return total;
}

function still(detector: StepDetector, seconds: number, start = 0, noise = 0.15) {
  const rnd = seededRandom(3);
  let total = 0;
  for (let i = 0; i < seconds * HZ; i++) {
    const t = start + (i * 1000) / HZ;
    total += detector.push({ t, x: (rnd() - 0.5) * noise, y: G + (rnd() - 0.5) * noise, z: (rnd() - 0.5) * noise });
  }
  return total;
}

describe('StepDetector', () => {
  it('counts a steady walk within a few steps', () => {
    const d = new StepDetector();
    const steps = walk(d, 60); // 60 s at 1.9 steps/s ≈ 114 steps
    expect(steps).toBeGreaterThanOrEqual(108);
    expect(steps).toBeLessThanOrEqual(116);
  });

  it('counts a fast run', () => {
    const steps = walk(new StepDetector(), 30, 2.8, 6); // ≈ 84 steps
    expect(steps).toBeGreaterThanOrEqual(78);
    expect(steps).toBeLessThanOrEqual(86);
  });

  it('ignores a phone lying still', () => {
    expect(still(new StepDetector(), 60)).toBe(0);
  });

  it('ignores a short shake of fewer than four bounces', () => {
    const d = new StepDetector();
    still(d, 2);
    const shake = walk(d, 1.2, 2.5, 5, 2000);
    const after = still(d, 5, 3200);
    expect(shake + after).toBe(0);
  });

  it('starts over after a long pause and still counts the next walk', () => {
    const d = new StepDetector();
    const first = walk(d, 20);
    still(d, 10, 20_000);
    const second = walk(d, 20, 1.9, 3, 30_000);
    expect(first).toBeGreaterThan(30);
    expect(second).toBeGreaterThan(30);
  });
});
