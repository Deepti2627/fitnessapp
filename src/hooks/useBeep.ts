import { useCallback, useRef } from 'react';
import { useAppStore } from '@/store/useAppStore';

/** Tiny Web Audio beep for timer cues: no audio files needed. */
export function useBeep() {
  const enabled = useAppStore((s) => s.settings.sound);
  const ctxRef = useRef<AudioContext | null>(null);
  return useCallback((freq = 880, durationMs = 160, count = 1) => {
    if (!enabled) return;
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      ctxRef.current ??= new AC();
      const ctx = ctxRef.current;
      for (let i = 0; i < count; i++) {
        const t = ctx.currentTime + i * (durationMs / 1000 + 0.08);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.25, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + durationMs / 1000);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + durationMs / 1000 + 0.02);
      }
    } catch {
      /* audio unavailable – ignore */
    }
  }, [enabled]);
}
