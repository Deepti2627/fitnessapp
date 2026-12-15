/**
 * Pedometer based on the phone's accelerometer.
 *
 * Each sample is the acceleration including gravity (m/s²). The detector
 *  1. tracks the direction of gravity, so it knows which way is "down" however the phone is held,
 *  2. splits movement into an up-down part (walking bounce) and a sideways part,
 *  3. finds peaks in the up-down part, and
 *  4. only counts a peak as a step when it looks like walking:
 *     - mostly vertical, not a sideways shake,
 *     - not too strong (a hard shake is far stronger than running),
 *     - not too soon after the last one (shaking is faster than any run),
 *     - evenly spaced with the steps before it, and
 *     - part of a run of several steps in a row, so a few jolts never count.
 * Anything that fails these checks breaks the rhythm and has to be re-confirmed.
 */

export interface MotionSample { t: number; x: number; y: number; z: number }

export interface StepDetectorOptions {
  /** Shortest time between two steps (ms). 280 ms ≈ 215 steps/min, a sprint. */
  minStepMs?: number;
  /** Longest time between two steps before the rhythm is considered broken (ms). */
  maxStepMs?: number;
  /** Steps in a row needed before any of them are counted. */
  confirmSteps?: number;
  /** Lowest up-down peak (m/s²) that can be a step. */
  minPeak?: number;
  /** Highest up-down peak (m/s²); stronger jolts are shaking or impacts. */
  maxPeak?: number;
}

const GRAVITY_TAU_MS = 600; // slow: follows gravity and how the phone is held
const SMOOTH_TAU_MS = 60;   // two passes: keeps the 1-3 Hz walking bounce, merges heel-strike echoes, weakens fast shaking
const MAX_SIDEWAYS_RATIO = 1.2; // sideways movement may be at most this much of the bounce
const RHYTHM_TOLERANCE = 0.4;   // a step may be up to 40% earlier or later than the recent pace

export class StepDetector {
  private readonly minStepMs: number;
  private readonly maxStepMs: number;
  private readonly confirmSteps: number;
  private readonly minPeak: number;
  private readonly maxPeak: number;

  private g: [number, number, number] | null = null;
  private lastT = 0;
  private vert1 = 0;
  private vert = 0;
  private side1 = 0;
  private side = 0;
  private prev = 0;
  private rising = false;
  private peakAvg: number;
  private lastPeakT = -Infinity;
  private lastStepT = -Infinity;
  private interval = 0;
  private pending = 0;
  private confirmed = false;

  constructor(opts: StepDetectorOptions = {}) {
    this.minStepMs = opts.minStepMs ?? 280;
    this.maxStepMs = opts.maxStepMs ?? 2000;
    this.confirmSteps = opts.confirmSteps ?? 6;
    this.minPeak = opts.minPeak ?? 0.6;
    this.maxPeak = opts.maxPeak ?? 9;
    this.peakAvg = this.minPeak * 2;
  }

  /** Feeds one sample. Returns how many steps became countable with it (0, 1, or the confirmed run). */
  push({ t, x, y, z }: MotionSample): number {
    if (![t, x, y, z].every(Number.isFinite)) return 0;
    if (!this.g) { this.g = [x, y, z]; this.lastT = t; return 0; }
    const dt = Math.min(Math.max(t - this.lastT, 1), 200);
    this.lastT = t;

    // Gravity direction (slow low-pass of each axis).
    const kg = dt / (GRAVITY_TAU_MS + dt);
    const g = this.g;
    g[0] += kg * (x - g[0]); g[1] += kg * (y - g[1]); g[2] += kg * (z - g[2]);
    const gLen = Math.hypot(g[0], g[1], g[2]) || 1;
    const ux = g[0] / gLen, uy = g[1] / gLen, uz = g[2] / gLen;

    // Movement split into up-down and sideways parts.
    const lx = x - g[0], ly = y - g[1], lz = z - g[2];
    const v = lx * ux + ly * uy + lz * uz;
    const h = Math.hypot(lx - v * ux, ly - v * uy, lz - v * uz);
    const ks = dt / (SMOOTH_TAU_MS + dt);
    this.vert1 += ks * (v - this.vert1);
    this.vert += ks * (this.vert1 - this.vert);
    this.side1 += ks * (h - this.side1);
    this.side += ks * (this.side1 - this.side);

    // Rhythm lapsed: unconfirmed steps are dropped.
    if (t - this.lastStepT > this.maxStepMs && (this.pending > 0 || this.confirmed)) this.breakRhythm();

    let counted = 0;
    const falling = this.vert < this.prev;
    if (this.rising && falling) counted = this.onPeak(this.prev, t);
    this.rising = this.vert > this.prev;
    this.prev = this.vert;
    return counted;
  }

  private onPeak(peak: number, t: number): number {
    if (peak < Math.max(this.minPeak, this.peakAvg * 0.45)) return 0; // too small: noise

    // Faster than any step: a strong one means shaking, a weak one is a heel-strike echo to ignore.
    if (t - this.lastPeakT < this.minStepMs) {
      if (peak >= this.peakAvg * 0.75) { this.lastPeakT = t; this.breakRhythm(); }
      return 0;
    }
    this.lastPeakT = t;
    if (peak > this.maxPeak || this.side > peak * MAX_SIDEWAYS_RATIO) { this.breakRhythm(); return 0; }

    const sinceStep = t - this.lastStepT;
    if (this.interval > 0 && sinceStep <= this.maxStepMs) {
      const ratio = sinceStep / this.interval;
      if (ratio < 1 - RHYTHM_TOLERANCE || ratio > 1 + RHYTHM_TOLERANCE) {
        // Uneven: this peak starts a new run.
        this.breakRhythm();
        this.lastStepT = t;
        this.pending = 1;
        return 0;
      }
    }

    if (sinceStep <= this.maxStepMs) this.interval = this.interval ? this.interval * 0.7 + sinceStep * 0.3 : sinceStep;
    this.peakAvg += 0.25 * (peak - this.peakAvg);
    this.lastStepT = t;

    if (this.confirmed) return 1;
    if (++this.pending >= this.confirmSteps) {
      const n = this.pending;
      this.pending = 0;
      this.confirmed = true;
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
    this.vert1 = this.vert = this.side1 = this.side = this.prev = 0;
    this.rising = false;
    this.peakAvg = this.minPeak * 2;
    this.lastPeakT = -Infinity;
    this.breakRhythm();
  }
}
