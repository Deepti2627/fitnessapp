/**
 * Pedometer based on the phone's accelerometer.
 *
 * Each sample is the acceleration including gravity (m/s²). The detector
 *  1. tracks the direction of gravity, so it knows which way is "down" however the phone is held,
 *  2. splits movement into an up-down part (the walking bounce) and a sideways part,
 *  3. takes a step candidate at each up-down peak that is the highest point within ±150 ms,
 *     so small bumps between steps are ignored, and
 *  4. judges the last 1.5 seconds of movement before counting a candidate:
 *     - shaking: sideways movement much larger than the bounce, or the bounce
 *       swinging faster than anyone steps, or far stronger than running;
 *     - rhythm: steps must be evenly spaced, and several in a row are needed
 *       before any are counted, so a few jolts never add steps.
 */

export interface MotionSample { t: number; x: number; y: number; z: number }

export type IgnoreReason = 'small' | 'sideways' | 'fast' | 'strong' | 'uneven';

export interface StepDetectorOptions {
  /** Shortest time between two steps (ms). 240 ms ≈ 250 steps/min, a sprint. */
  minStepMs?: number;
  /** Longest time between two steps before the rhythm is considered broken (ms). */
  maxStepMs?: number;
  /** Steps in a row needed before any of them are counted. */
  confirmSteps?: number;
  /** Lowest smoothed up-down peak (m/s²) that can be a step. */
  minPeak?: number;
  /** Highest smoothed up-down peak (m/s²); stronger is shaking or an impact. */
  maxPeak?: number;
}

const GRAVITY_TAU_MS = 600;   // slow: follows gravity and how the phone is held
const SMOOTH_TAU_MS = 55;     // two passes: keeps the walking bounce, removes jitter
const PEAK_HALF_WINDOW = 150; // a step peak is the highest point within ±150 ms
const JUDGE_WINDOW = 1500;    // movement history used to spot shaking (ms)
const SIDEWAYS_RATIO = 2;     // sideways RMS above this × up-down RMS is shaking
const MAX_SWINGS_PER_S = 4.2; // up-down swings faster than this are shaking
const RHYTHM_TOLERANCE = 0.45;

interface Sample { t: number; peakSig: number; v: number; h: number; swing: number }

export interface DetectorStats { steps: number; ignored: Record<IgnoreReason, number>; last: IgnoreReason | null }

export class StepDetector {
  private readonly minStepMs: number;
  private readonly maxStepMs: number;
  private readonly confirmSteps: number;
  private readonly minPeak: number;
  private readonly maxPeak: number;

  private g: [number, number, number] | null = null;
  private lastT = 0;
  private s1 = 0;
  private s2 = 0;
  private buf: Sample[] = [];
  private checked = -Infinity;
  private peakAvg: number;
  private lastStepT = -Infinity;
  private interval = 0;
  private pending = 0;
  private confirmed = false;
  readonly stats: DetectorStats = { steps: 0, ignored: { small: 0, sideways: 0, fast: 0, strong: 0, uneven: 0 }, last: null };

  constructor(opts: StepDetectorOptions = {}) {
    this.minStepMs = opts.minStepMs ?? 240;
    this.maxStepMs = opts.maxStepMs ?? 2000;
    this.confirmSteps = opts.confirmSteps ?? 5;
    this.minPeak = opts.minPeak ?? 0.45;
    this.maxPeak = opts.maxPeak ?? 9;
    this.peakAvg = this.minPeak * 2;
  }

  /** Feeds one sample. Returns how many steps became countable with it (0, 1, or the confirmed run). */
  push({ t, x, y, z }: MotionSample): number {
    if (![t, x, y, z].every(Number.isFinite)) return 0;
    if (!this.g) { this.g = [x, y, z]; this.lastT = t; return 0; }
    const dt = Math.min(Math.max(t - this.lastT, 1), 200);
    this.lastT = t;

    const kg = dt / (GRAVITY_TAU_MS + dt);
    const g = this.g;
    g[0] += kg * (x - g[0]); g[1] += kg * (y - g[1]); g[2] += kg * (z - g[2]);
    const gLen = Math.hypot(g[0], g[1], g[2]) || 1;
    const ux = g[0] / gLen, uy = g[1] / gLen, uz = g[2] / gLen;

    const lx = x - g[0], ly = y - g[1], lz = z - g[2];
    const v = lx * ux + ly * uy + lz * uz;
    const h = Math.hypot(lx - v * ux, ly - v * uy, lz - v * uz);
    const ks = dt / (SMOOTH_TAU_MS + dt);
    this.s1 += ks * (v - this.s1);
    this.s2 += ks * (this.s1 - this.s2);

    this.buf.push({ t, peakSig: this.s2, v, h, swing: this.s1 });
    while (this.buf.length && this.buf[0].t < t - JUDGE_WINDOW - PEAK_HALF_WINDOW) this.buf.shift();

    if (t - this.lastStepT > this.maxStepMs && (this.pending > 0 || this.confirmed)) this.breakRhythm();
    return this.scanForPeak(t);
  }

  /** Looks at samples that now have 150 ms of data on both sides and handles any local maximum. */
  private scanForPeak(now: number): number {
    let counted = 0;
    const buf = this.buf;
    for (let i = 0; i < buf.length; i++) {
      const c = buf[i];
      if (c.t <= this.checked) continue;
      if (c.t > now - PEAK_HALF_WINDOW) break;
      this.checked = c.t;
      if (c.peakSig <= 0) continue;
      let isMax = true;
      for (let j = i - 1; j >= 0 && buf[j].t >= c.t - PEAK_HALF_WINDOW; j--) if (buf[j].peakSig > c.peakSig) { isMax = false; break; }
      if (isMax) for (let j = i + 1; j < buf.length && buf[j].t <= c.t + PEAK_HALF_WINDOW; j++) if (buf[j].peakSig >= c.peakSig) { isMax = false; break; }
      if (isMax) counted += this.onPeak(c.peakSig, c.t);
    }
    return counted;
  }

  /** Decides from the last 1.5 s whether the phone is being shaken rather than carried. */
  private judge(at: number): IgnoreReason | null {
    const win = this.buf.filter((s) => s.t >= at - JUDGE_WINDOW && s.t <= at + PEAK_HALF_WINDOW);
    if (win.length < 5) return null;
    let vv = 0, hh = 0;
    for (const s of win) { vv += s.v * s.v; hh += s.h * s.h; }
    const vRms = Math.sqrt(vv / win.length), hRms = Math.sqrt(hh / win.length);
    if (hRms > SIDEWAYS_RATIO * vRms) return 'sideways';
    // Count up-down swings, with hysteresis so sensor noise is not a swing.
    const hyst = Math.max(0.15, 0.3 * vRms);
    let up = false, swings = 0;
    for (const s of win) {
      if (!up && s.swing > hyst) { up = true; swings++; } else if (up && s.swing < -hyst) up = false;
    }
    const span = (win[win.length - 1].t - win[0].t) / 1000;
    if (span > 0.5 && swings / span > MAX_SWINGS_PER_S) return 'fast';
    return null;
  }

  private ignore(reason: IgnoreReason, breakRun: boolean): number {
    this.stats.ignored[reason]++;
    this.stats.last = reason;
    if (breakRun) this.breakRhythm();
    return 0;
  }

  private onPeak(peak: number, t: number): number {
    if (peak < Math.max(this.minPeak, this.peakAvg * 0.4)) return this.ignore('small', false);
    if (peak > this.maxPeak) return this.ignore('strong', true);
    const shake = this.judge(t);
    if (shake) return this.ignore(shake, true);

    const sinceStep = t - this.lastStepT;
    if (sinceStep < this.minStepMs) return this.ignore('fast', true);
    if (this.interval > 0 && sinceStep <= this.maxStepMs) {
      const ratio = sinceStep / this.interval;
      if (ratio < 1 - RHYTHM_TOLERANCE || ratio > 1 + RHYTHM_TOLERANCE) {
        this.ignore('uneven', true);
        this.lastStepT = t; // this peak starts a new run
        this.pending = 1;
        return 0;
      }
    }

    if (sinceStep <= this.maxStepMs) this.interval = this.interval ? this.interval * 0.7 + sinceStep * 0.3 : sinceStep;
    this.peakAvg += 0.25 * (peak - this.peakAvg);
    this.lastStepT = t;
    this.stats.last = null;

    if (this.confirmed) { this.stats.steps++; return 1; }
    if (++this.pending >= this.confirmSteps) {
      const n = this.pending;
      this.pending = 0;
      this.confirmed = true;
      this.stats.steps += n;
      return n;
    }
    return 0;
  }

  private breakRhythm() {
    this.pending = 0;
    this.confirmed = false;
    this.interval = 0;
    this.lastStepT = -Infinity;
  }

  /** True while a walking rhythm is confirmed. */
  get walking(): boolean { return this.confirmed; }

  reset(): void {
    this.g = null;
    this.s1 = this.s2 = 0;
    this.buf = [];
    this.checked = -Infinity;
    this.peakAvg = this.minPeak * 2;
    this.breakRhythm();
  }
}
