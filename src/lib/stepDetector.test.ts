import { describe, expect, it } from 'vitest';
import { StepDetector } from './stepDetector';
import { seededRandom } from './random';

const HZ = 60;
const G = 9.81;
type Vec = [number, number, number];

/** "Down" for a phone held upright in the hand, and for one lying tilted in a pocket. */
const UPRIGHT: Vec = [0, 1, 0];
const TILTED: Vec = (() => { const v: Vec = [0.5, 0.6, 0.62]; const n = Math.hypot(...v); return v.map((c) => c / n) as Vec; })();
/** A direction at right angles to "down" for the upright phone. */
const SIDEWAYS: Vec = [1, 0, 0];

interface Motion {
  seconds: number;
  start?: number;
  /** Movement along gravity and sideways (m/s²) at time t (ms). */
  vertical?: (t: number) => number;
  sideways?: (t: number) => number;
  down?: Vec;
  noise?: number;
  seed?: number;
}

function feed(d: StepDetector, { seconds, start = 0, vertical = () => 0, sideways = () => 0, down = UPRIGHT, noise = 0.25, seed = 7 }: Motion) {
  const rnd = seededRandom(seed);
  let total = 0;
  for (let i = 0; i < seconds * HZ; i++) {
    const t = start + (i * 1000) / HZ;
    const v = vertical(t), s = sideways(t);
    const n = () => (rnd() - 0.5) * 2 * noise;
    total += d.push({
      t,
      x: down[0] * (G + v) + SIDEWAYS[0] * s + n(),
      y: down[1] * (G + v) + SIDEWAYS[1] * s + n(),
      z: down[2] * (G + v) + SIDEWAYS[2] * s + n(),
    });
  }
  return total;
}

const wave = (hz: number, amp: number) => (t: number) => amp * Math.sin((2 * Math.PI * hz * t) / 1000);
/** Footstep: a sharp bounce, plus a small heel-strike echo shortly after. */
const footsteps = (hz: number, amp: number) => (t: number) => {
  const phase = ((t / 1000) * hz) % 1;
  return amp * Math.sin(2 * Math.PI * phase) + amp * 0.25 * Math.sin(6 * Math.PI * phase);
};

describe('StepDetector: walking', () => {
  it('counts a steady walk within a few steps', () => {
    const steps = feed(new StepDetector(), { seconds: 60, vertical: wave(1.9, 3) }); // ≈ 114
    expect(steps).toBeGreaterThanOrEqual(108);
    expect(steps).toBeLessThanOrEqual(116);
  });

  it('counts a walk with a phone tilted in a pocket', () => {
    const steps = feed(new StepDetector(), { seconds: 60, vertical: wave(1.8, 2.5), down: TILTED }); // ≈ 108
    expect(steps).toBeGreaterThanOrEqual(102);
    expect(steps).toBeLessThanOrEqual(110);
  });

  it('counts footsteps that have a heel-strike echo', () => {
    const steps = feed(new StepDetector(), { seconds: 60, vertical: footsteps(1.9, 3) }); // ≈ 114
    expect(steps).toBeGreaterThanOrEqual(106);
    expect(steps).toBeLessThanOrEqual(116);
  });

  it('counts a run', () => {
    const steps = feed(new StepDetector(), { seconds: 30, vertical: wave(2.8, 8) }); // ≈ 84
    expect(steps).toBeGreaterThanOrEqual(78);
    expect(steps).toBeLessThanOrEqual(86);
  });

  it('counts a gentle, slow walk', () => {
    const steps = feed(new StepDetector(), { seconds: 60, vertical: wave(1.4, 1.4) }); // ≈ 84
    expect(steps).toBeGreaterThanOrEqual(78);
    expect(steps).toBeLessThanOrEqual(86);
  });

  it('counts a hard sprint', () => {
    const steps = feed(new StepDetector(), { seconds: 20, vertical: wave(3.3, 14) }); // ≈ 66
    expect(steps).toBeGreaterThanOrEqual(60);
    expect(steps).toBeLessThanOrEqual(68);
  });

  it('counts a realistic hand-held walk: forward sway as large as the bounce, uneven timing, more noise', () => {
    const rnd = seededRandom(5);
    // Step times with ±10% jitter around 1.8 steps/s.
    const times: number[] = [];
    for (let t = 0; t < 60_000; t += (1000 / 1.8) * (0.9 + rnd() * 0.2)) times.push(t);
    const phaseAt = (t: number) => {
      let i = 0; while (i < times.length - 1 && times[i + 1] <= t) i++;
      const next = times[i + 1] ?? times[i] + 555;
      return (t - times[i]) / (next - times[i]);
    };
    const vertical = (t: number) => 2.2 * Math.sin(2 * Math.PI * phaseAt(t)) + 0.5 * Math.sin(4 * Math.PI * phaseAt(t));
    const sideways = (t: number) => 2.4 * Math.cos(2 * Math.PI * phaseAt(t)) + 1.2 * Math.sin(Math.PI * t / 555);
    const steps = feed(new StepDetector(), { seconds: 60, vertical, sideways, noise: 0.5, down: UPRIGHT });
    expect(steps).toBeGreaterThanOrEqual(times.length - 8);
    expect(steps).toBeLessThanOrEqual(times.length + 2);
  });

  it('counts a pocket walk with sharp heel strikes', () => {
    const heel = (t: number) => { const ph = ((t / 1000) * 1.9) % 1; return 7 * Math.exp(-(((ph - 0.1) / 0.05) ** 2)) - 1.2 + 1.5 * Math.sin(2 * Math.PI * ph); };
    const steps = feed(new StepDetector(), { seconds: 60, vertical: heel, sideways: wave(1.9, 1.5), down: TILTED }); // ≈ 114
    expect(steps).toBeGreaterThanOrEqual(106);
    expect(steps).toBeLessThanOrEqual(116);
  });

  it('counts walking that has some natural arm sway', () => {
    const steps = feed(new StepDetector(), { seconds: 60, vertical: wave(1.9, 3), sideways: wave(0.95, 1.5) });
    expect(steps).toBeGreaterThanOrEqual(104);
  });

  it('starts over after a long pause and still counts the next walk', () => {
    const d = new StepDetector();
    const first = feed(d, { seconds: 20, vertical: wave(1.9, 3) });
    feed(d, { seconds: 10, start: 20_000 });
    const second = feed(d, { seconds: 20, start: 30_000, vertical: wave(1.9, 3) });
    expect(first).toBeGreaterThan(30);
    expect(second).toBeGreaterThan(30);
  });
});

describe('StepDetector: not walking', () => {
  it('ignores a phone lying still', () => {
    expect(feed(new StepDetector(), { seconds: 60 })).toBe(0);
  });

  it('ignores shaking the phone side to side', () => {
    expect(feed(new StepDetector(), { seconds: 20, sideways: wave(2, 8) })).toBe(0);
    expect(feed(new StepDetector(), { seconds: 20, sideways: wave(4, 12) })).toBe(0);
  });

  it('ignores fast up-and-down shaking', () => {
    expect(feed(new StepDetector(), { seconds: 20, vertical: wave(5, 6) })).toBe(0);
    expect(feed(new StepDetector(), { seconds: 20, vertical: wave(7, 10) })).toBe(0);
  });

  it('ignores hard shaking at walking pace', () => {
    expect(feed(new StepDetector(), { seconds: 20, vertical: wave(2, 22) })).toBe(0);
  });

  it('ignores mostly sideways diagonal shaking', () => {
    expect(feed(new StepDetector(), { seconds: 20, vertical: wave(2.5, 3), sideways: wave(2.5, 10) })).toBe(0);
  });

  it('ignores random jolts, like a phone in a bag', () => {
    const rnd = seededRandom(11);
    const bumps = Array.from({ length: 40 }, () => ({ at: rnd() * 20_000, amp: 2 + rnd() * 6 }));
    const jolts = (t: number) => bumps.reduce((s, b) => s + b.amp * Math.exp(-(((t - b.at) / 60) ** 2)), 0);
    expect(feed(new StepDetector(), { seconds: 20, vertical: jolts })).toBeLessThanOrEqual(6);
  });

  it('ignores a short shake of a few bounces', () => {
    const d = new StepDetector();
    feed(d, { seconds: 2 });
    const shake = feed(d, { seconds: 1.5, start: 2000, vertical: wave(2.5, 5) });
    const after = feed(d, { seconds: 5, start: 3500 });
    expect(shake + after).toBe(0);
  });

  it('stops counting when walking turns into shaking', () => {
    const d = new StepDetector();
    const walked = feed(d, { seconds: 20, vertical: wave(1.9, 3) });
    const shaken = feed(d, { seconds: 10, start: 20_000, sideways: wave(3, 10), vertical: wave(6, 6) });
    expect(walked).toBeGreaterThan(30);
    expect(shaken).toBeLessThanOrEqual(2);
  });
});
