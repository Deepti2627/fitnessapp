import { useSyncExternalStore } from 'react';
import { StepDetector, type IgnoreReason } from './stepDetector';
import { todayKey } from './date';

/**
 * Live step counting from the phone's motion sensor while FitTrack is open.
 * Browsers pause the sensor when the screen is off or the app is in the
 * background, so counting is only active while the app is visible.
 */

export type TrackerStatus = 'idle' | 'starting' | 'counting' | 'paused' | 'unsupported' | 'insecure' | 'denied';

export interface TrackerState {
  status: TrackerStatus;
  /** Steps counted since counting was turned on in this visit. */
  sessionSteps: number;
  /** True while a walking rhythm is detected. */
  walking: boolean;
  /** True while the screen is being kept awake. */
  awake: boolean;
  /** Movements that were not counted as steps, by reason, since counting started. */
  ignored: Record<IgnoreReason, number>;
  /** Why the most recent movement was not counted, or null if it was a step. */
  lastIgnored: IgnoreReason | null;
  /** Motion readings received from the sensor since counting started. */
  samples: number;
}

type Sink = (date: string, steps: number) => void;
type DeviceMotionWithPermission = typeof DeviceMotionEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };
interface WakeLockSentinelLike { release: () => Promise<void>; addEventListener: (t: 'release', cb: () => void) => void }

const FLUSH_MS = 4000;
const NO_SENSOR_MS = 3000;

const noIgnored = (): Record<IgnoreReason, number> => ({ small: 0, sideways: 0, fast: 0, strong: 0, uneven: 0 });
let state: TrackerState = { status: 'idle', sessionSteps: 0, walking: false, awake: false, ignored: noIgnored(), lastIgnored: null, samples: 0 };
let samples = 0;
let ignoredTotal = 0;
const listeners = new Set<() => void>();
const detector = new StepDetector();
let sink: Sink | null = null;
let unflushed = 0;
let flushTimer: ReturnType<typeof setInterval> | null = null;
let sensorCheck: ReturnType<typeof setTimeout> | null = null;
let gotSample = false;
let wantAwake = false;
let wakeLock: WakeLockSentinelLike | null = null;

function update(patch: Partial<TrackerState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function flush() {
  if (unflushed > 0 && sink) sink(todayKey(), unflushed);
  unflushed = 0;
}

function onMotion(e: DeviceMotionEvent) {
  const a = e.accelerationIncludingGravity;
  if (!a || a.x == null || a.y == null || a.z == null) return;
  gotSample = true;
  samples++;
  if (state.status === 'starting') update({ status: 'counting' });
  const n = detector.push({ t: e.timeStamp || performance.now(), x: a.x, y: a.y, z: a.z });
  const { ignored, last } = detector.stats;
  const total = ignored.small + ignored.sideways + ignored.fast + ignored.strong + ignored.uneven;
  const patch: Partial<TrackerState> = {};
  if (n > 0) { unflushed += n; patch.sessionSteps = state.sessionSteps + n; }
  if (state.walking !== detector.walking) patch.walking = detector.walking;
  if (total !== ignoredTotal || last !== state.lastIgnored) { ignoredTotal = total; patch.ignored = { ...ignored }; patch.lastIgnored = last; }
  if (samples % 30 === 0) patch.samples = samples;
  if (Object.keys(patch).length) update(patch);
}

async function acquireWakeLock() {
  const wl = (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<WakeLockSentinelLike> } }).wakeLock;
  if (!wantAwake || !wl || wakeLock || document.visibilityState !== 'visible') return;
  try {
    wakeLock = await wl.request('screen');
    wakeLock.addEventListener('release', () => { wakeLock = null; update({ awake: false }); });
    update({ awake: true });
  } catch {
    update({ awake: false });
  }
}

function onVisibility() {
  if (document.visibilityState === 'hidden') {
    flush();
    detector.reset();
    if (state.status === 'counting') update({ status: 'paused', walking: false });
  } else {
    if (state.status === 'paused') update({ status: 'counting' });
    void acquireWakeLock();
  }
}

/** Whether this browser can count steps at all, before asking. */
export function sensorAvailability(): 'ok' | 'unsupported' | 'insecure' {
  if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) return 'unsupported';
  if (!window.isSecureContext) return 'insecure';
  return 'ok';
}

/** Starts counting. Must be called from a tap on iPhone; Android allows it any time. */
export async function startTracking(addSteps: Sink): Promise<TrackerStatus> {
  sink = addSteps;
  if (state.status === 'counting' || state.status === 'starting' || state.status === 'paused') return state.status;
  const avail = sensorAvailability();
  if (avail !== 'ok') { update({ status: avail }); return avail; }

  const DME = window.DeviceMotionEvent as DeviceMotionWithPermission;
  if (typeof DME.requestPermission === 'function') {
    try {
      if ((await DME.requestPermission()) !== 'granted') { update({ status: 'denied' }); return 'denied'; }
    } catch {
      update({ status: 'denied' });
      return 'denied';
    }
  }

  detector.reset();
  Object.assign(detector.stats, { steps: 0, last: null, ignored: noIgnored() });
  gotSample = false;
  samples = ignoredTotal = 0;
  update({ status: 'starting', sessionSteps: 0, walking: false, ignored: noIgnored(), lastIgnored: null, samples: 0 });
  window.addEventListener('devicemotion', onMotion);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', flush);
  flushTimer = setInterval(flush, FLUSH_MS);
  sensorCheck = setTimeout(() => {
    // Desktops expose the event but never fire it.
    if (!gotSample && state.status === 'starting') { stopTracking(); update({ status: 'unsupported' }); }
  }, NO_SENSOR_MS);
  void acquireWakeLock();
  return 'starting';
}

export function stopTracking() {
  flush();
  window.removeEventListener('devicemotion', onMotion);
  document.removeEventListener('visibilitychange', onVisibility);
  window.removeEventListener('pagehide', flush);
  if (flushTimer) clearInterval(flushTimer);
  if (sensorCheck) clearTimeout(sensorCheck);
  flushTimer = sensorCheck = null;
  void wakeLock?.release();
  wakeLock = null;
  detector.reset();
  update({ status: 'idle', walking: false, awake: false });
}

/** Keeps the screen on while counting, so steps are not missed when it would turn off. */
export function setKeepAwake(on: boolean) {
  wantAwake = on;
  if (on) void acquireWakeLock();
  else { void wakeLock?.release(); wakeLock = null; update({ awake: false }); }
}

export const isTracking = () => state.status === 'counting' || state.status === 'starting' || state.status === 'paused';

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const snapshot = () => state;
export const useStepTracker = () => useSyncExternalStore(subscribe, snapshot, snapshot);
