import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Drift-free timer. In 'countdown' mode it counts down from `durationSec` and calls onComplete at zero;
 * in 'stopwatch' mode it counts up. Elapsed time is computed from timestamps, so throttled tabs stay accurate.
 */
export function useTimer({ mode, durationSec = 0, onComplete }: { mode: 'countdown' | 'stopwatch'; durationSec?: number; onComplete?: () => void }) {
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const startedAt = useRef<number | null>(null);
  const baseMs = useRef(0);
  const completeRef = useRef(onComplete);
  const doneRef = useRef(false);
  completeRef.current = onComplete;

  const read = () => baseMs.current + (startedAt.current ? Date.now() - startedAt.current : 0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const ms = read();
      setElapsedMs(ms);
      if (mode === 'countdown' && ms >= durationSec * 1000 && !doneRef.current) {
        doneRef.current = true;
        baseMs.current = durationSec * 1000;
        startedAt.current = null;
        setRunning(false);
        setElapsedMs(durationSec * 1000);
        completeRef.current?.();
      }
    }, 200);
    return () => clearInterval(id);
  }, [running, mode, durationSec]);

  const start = useCallback(() => {
    if (startedAt.current) return;
    startedAt.current = Date.now();
    setRunning(true);
  }, []);

  const pause = useCallback(() => {
    if (!startedAt.current) return;
    baseMs.current = read();
    startedAt.current = null;
    setElapsedMs(baseMs.current);
    setRunning(false);
  }, []);

  const reset = useCallback((autoStart = false) => {
    baseMs.current = 0;
    doneRef.current = false;
    setElapsedMs(0);
    startedAt.current = autoStart ? Date.now() : null;
    setRunning(autoStart);
  }, []);

  /** Shift the countdown by `sec` seconds (positive adds time). */
  const addTime = useCallback((sec: number) => {
    baseMs.current = Math.max(0, read() - sec * 1000);
    if (startedAt.current) startedAt.current = Date.now();
    setElapsedMs(baseMs.current);
  }, []);

  const elapsedSec = elapsedMs / 1000;
  const remainingSec = Math.max(0, durationSec - elapsedSec);
  return { running, elapsedSec, remainingSec, start, pause, reset, addTime, toggle: running ? pause : start };
}
