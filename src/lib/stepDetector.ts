/**
 * Pedometer based on the phone's accelerometer.
 *
 * Each sample is the acceleration including gravity (m/s²). The detector
 *  1. tracks gravity with a slow low-pass filter and removes it,
 *  2. smooths what is left with a fast low-pass filter,
 *  3. counts a step on each peak above an adaptive threshold, and
 *  4. only credits steps once a regular walking rhythm is confirmed, so that
 *     picking the phone up or shaking it does not add steps.
 */

export interface MotionSample { t: number; x: number; y: number; z: number }

export interface StepDetectorOptions {
  /** Shortest time between two steps (ms). 300 ms ≈ 200 steps/min, a fast run. */
  minStepMs?: number;
  /** Longest time between two steps before the rhythm is considered broken (ms). */
  maxStepMs?: number;
  /** Steps in a row needed before any of them are counted. */
  confirmSteps?: number;
  /** Lowest peak height (m/s²) that can count as a step. */
  minPeak?: number;
}

const GRAVITY_ALPHA = 0.04; // slow: follows gravity and phone orientation
const SMOOTH_ALPHA = 0.35;  // fast: removes sensor jitter

export class StepDetector {
  private readonly minStepMs: number;
  private readonly maxStepMs: number;
  private readonly confirmSteps: number;
  private readonly minPeak: number;

  private gravity: number | null = null;
  private smooth = 0;
  private prev = 0;
  private rising = false;
  private peakAvg: number;
  private lastStepT = -Infinity;
  private pending = 0;
  private confirmed = false;

  constructor(opts: StepDetectorOptions = {}) {
    this.minStepMs = opts.minStepMs ?? 300;
    this.maxStepMs = opts.maxStepMs ?? 2000;
    this.confirmSteps = opts.confirmSteps ?? 4;
    this.minPeak = opts.minPeak ?? 1.1;
    this.peakAvg = this.minPeak * 2;
  }

  /** Feeds one sample. Returns how many steps became countable with it (usually 0 or 1). */
  push({ t, x, y, z }: MotionSample): number {
    const mag = Math.sqrt(x * x + y * y + z * z);
    if (!Number.isFinite(mag)) return 0;
    if (this.gravity === null) this.gravity = mag;
    this.gravity += GRAVITY_ALPHA * (mag - this.gravity);
    this.smooth += SMOOTH_ALPHA * (mag - this.gravity - this.smooth);

    // Rhythm broken: drop unconfirmed steps and start again.
    if (t - this.lastStepT > this.maxStepMs && (this.pending > 0 || this.confirmed)) {
      this.pending = 0;
      this.confirmed = false;
    }

    let counted = 0;
    const falling = this.smooth < this.prev;
    if (this.rising && falling) {
      const peak = this.prev;
      const threshold = Math.max(this.minPeak, this.peakAvg * 0.5);
      if (peak >= threshold && t - this.lastStepT >= this.minStepMs) {
        this.peakAvg += 0.25 * (Math.min(peak, this.peakAvg * 3) - this.peakAvg);
        this.lastStepT = t;
        if (this.confirmed) counted = 1;
        else if (++this.pending >= this.confirmSteps) {
          counted = this.pending;
          this.pending = 0;
          this.confirmed = true;
        }
      }
    }
    this.rising = this.smooth > this.prev;
    this.prev = this.smooth;
    return counted;
  }

  /** True while a walking rhythm is confirmed. */
  get walking(): boolean { return this.confirmed; }

  reset(): void {
    this.gravity = null;
    this.smooth = this.prev = 0;
    this.rising = false;
    this.peakAvg = this.minPeak * 2;
    this.lastStepT = -Infinity;
    this.pending = 0;
    this.confirmed = false;
  }
}
