import { Fragment, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Footprints, MonitorSmartphone, Pause, Play, ShieldAlert, Sun } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Field';
import { toast } from '@/components/ui/Toast';
import { useAppStore } from '@/store/useAppStore';
import { isTracking, sensorAvailability, setKeepAwake, startTracking, stopTracking, useStepTracker, type TrackerStatus } from '@/lib/stepTracker';
import type { IgnoreReason } from '@/lib/stepDetector';

/** Why a movement was not counted, in plain words. */
const IGNORE_LABELS: Record<IgnoreReason, string> = {
  sideways: 'Sideways shake',
  fast: 'Too fast for steps',
  strong: 'Too strong for steps',
  uneven: 'Uneven rhythm',
  small: 'Small bumps',
};
import { cn } from '@/lib/cn';

const MESSAGES: Partial<Record<TrackerStatus, { title: string; text: string }>> = {
  unsupported: { title: 'No motion sensor found', text: 'Open FitTrack on your phone to count steps. Computers don’t have a step sensor.' },
  insecure: { title: 'Needs a secure link', text: 'Step counting only works when FitTrack is opened over https, for example from the installed app.' },
  denied: { title: 'Motion access was blocked', text: 'Allow motion and orientation access for this site in your browser settings, then try again.' },
};

/**
 * Keeps the phone sensor in step with the saved setting while the app is open.
 * Mounted once at the app root so counting continues across pages.
 */
export function StepCounterSync() {
  const { on, keepAwake, hasProfile } = useAppStore(useShallow((s) => ({ on: s.settings.stepCounter, keepAwake: s.settings.keepAwake, hasProfile: !!s.profile })));
  const addSteps = useAppStore((s) => s.addSteps);
  useEffect(() => {
    if (on && hasProfile) void startTracking(addSteps);
    else if (isTracking()) stopTracking();
  }, [on, hasProfile, addSteps]);
  useEffect(() => { setKeepAwake(on && keepAwake); }, [on, keepAwake]);
  return null;
}

/** Small live badge for headers while the counter runs. */
export function StepCounterBadge({ className }: { className?: string }) {
  const { status, walking, sessionSteps } = useStepTracker();
  if (status !== 'counting' && status !== 'starting') return null;
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full bg-lime-400/15 px-2.5 py-1 text-[11px] font-bold text-accent-ink', className)} title="Counting steps with your phone">
      <span className="relative flex h-2 w-2">
        {walking && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime-400 opacity-75" />}
        <span className="relative inline-flex h-2 w-2 rounded-full bg-lime-400" />
      </span>
      <Footprints className="h-3.5 w-3.5" />
      <span className="num">+{sessionSteps.toLocaleString()}</span>
    </span>
  );
}

/** Start/stop control with live status. Used in the steps dialog and in Settings. */
export function StepCounterPanel({ compact = false }: { compact?: boolean }) {
  const { on, keepAwake } = useAppStore(useShallow((s) => ({ on: s.settings.stepCounter, keepAwake: s.settings.keepAwake })));
  const updateSettings = useAppStore((s) => s.updateSettings);
  const addSteps = useAppStore((s) => s.addSteps);
  const { status, sessionSteps, walking, awake, ignored, lastIgnored, samples } = useStepTracker();
  const problem = MESSAGES[status] ?? (sensorAvailability() !== 'ok' ? MESSAGES[sensorAvailability() as TrackerStatus] : undefined);
  const running = on && (status === 'counting' || status === 'starting' || status === 'paused');

  const toggle = async () => {
    if (running) {
      updateSettings({ stepCounter: false });
      toast(sessionSteps > 0 ? `Step counter off. ${sessionSteps.toLocaleString()} steps added today.` : 'Step counter off', 'info');
      return;
    }
    // Start from the tap itself: iPhone only grants motion access inside a user gesture.
    const result = await startTracking(addSteps);
    if (result === 'starting' || result === 'counting') {
      updateSettings({ stepCounter: true });
      toast('Counting steps. Keep FitTrack open while you walk.');
    } else {
      updateSettings({ stepCounter: false });
    }
  };

  const statusLine = status === 'starting' ? 'Connecting to the motion sensor…'
    : status === 'paused' ? 'Paused while FitTrack is in the background'
    : walking ? 'Walking detected' : 'Waiting for you to walk';

  return (
    <div className={cn('rounded-2xl border border-border bg-ink-800 p-4', compact && 'p-3.5')}>
      <div className="flex items-start gap-3">
        <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl', running ? 'bg-lime-400 text-on-accent' : 'bg-ink-700 text-fg-muted')}>
          <Footprints className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Phone step counter</p>
          {running ? (
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-fg-muted">
              <span className={cn('h-1.5 w-1.5 rounded-full', walking ? 'bg-lime-400' : 'bg-fg-subtle')} /> {statusLine}
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-fg-muted">Counts your steps with the phone’s motion sensor and adds them to today.</p>
          )}
        </div>
        <Button size="sm" variant={running ? 'outline' : 'primary'} onClick={toggle} disabled={!running && !!problem && status !== 'denied'}
          icon={running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}>
          {running ? 'Stop' : 'Start'}
        </Button>
      </div>

      {running && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="overflow-hidden">
          <div className="mt-4 flex items-end justify-between gap-3 rounded-xl bg-ink-850 px-4 py-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">Counted this session</p>
              <motion.p key={sessionSteps} initial={{ scale: 1.08 }} animate={{ scale: 1 }} className="num text-3xl font-bold leading-none">{sessionSteps.toLocaleString()}</motion.p>
            </div>
            <p className="text-right text-[11px] text-fg-subtle">Saved to today<br />every few seconds</p>
          </div>
          <details className="group mt-2 rounded-xl px-1 text-xs text-fg-muted">
            <summary className="cursor-pointer select-none py-1.5 font-semibold text-fg-subtle hover:text-fg">Sensor details</summary>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 pb-1 pt-1">
              <dt>Sensor readings</dt><dd className="num text-right text-fg">{samples.toLocaleString()}</dd>
              {(Object.keys(IGNORE_LABELS) as IgnoreReason[]).map((r) => (
                <Fragment key={r}><dt>{IGNORE_LABELS[r]}</dt><dd className="num text-right text-fg">{ignored[r].toLocaleString()}</dd></Fragment>
              ))}
            </dl>
            <p className="pb-1 text-fg-subtle">Last movement: <span className="font-semibold text-fg">{lastIgnored ? IGNORE_LABELS[lastIgnored].toLowerCase() : 'counted as a step'}</span></p>
          </details>
        </motion.div>
      )}

      {problem && !running && (
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-warn/10 px-3 py-2.5 text-xs text-fg-muted">
          {status === 'denied' ? <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warn" /> : <MonitorSmartphone className="mt-0.5 h-4 w-4 shrink-0 text-warn" />}
          <p><span className="font-semibold text-fg">{problem.title}.</span> {problem.text}</p>
        </div>
      )}

      {!compact && (
        <div className="mt-4 space-y-3 border-t border-border pt-4">
          <Switch checked={keepAwake} onChange={(v) => updateSettings({ keepAwake: v })}
            label={<span className="flex items-center gap-1.5"><Sun className="h-4 w-4 text-fg-subtle" /> Keep screen on while counting{awake && <span className="text-[11px] font-semibold text-accent-ink">· on</span>}</span>} />
          <p className="text-xs leading-relaxed text-fg-subtle">
            Android pauses the sensor when the screen turns off or you switch apps, so steps are counted only while FitTrack is open.
            Turn on “Keep screen on” for walks with the phone in your hand. Steps taken with the app closed can be added with “Log steps” on the dashboard.
          </p>
        </div>
      )}
    </div>
  );
}
