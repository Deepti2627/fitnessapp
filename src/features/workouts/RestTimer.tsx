import { Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { useState } from 'react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Button } from '@/components/ui/Button';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { useTimer } from '@/hooks/useTimer';
import { useBeep } from '@/hooks/useBeep';
import { formatDuration } from '@/lib/date';

const PRESETS = [30, 45, 60, 90, 120];

/** Standalone rest timer for training outside the guided player. */
export function RestTimer() {
  const [duration, setDuration] = useState(60);
  const beep = useBeep();
  const timer = useTimer({ mode: 'countdown', durationSec: duration, onComplete: () => beep(1046, 220, 3) });
  const finished = timer.remainingSec === 0;

  return (
    <Card>
      <CardHeader icon={<Timer className="h-4 w-4" />} title="Rest timer" subtitle="Use between sets" />
      <div className="flex flex-col items-center gap-4">
        <ProgressRing value={timer.remainingSec / duration} size={150} stroke={10} color={finished ? 'var(--color-series-orange)' : 'var(--color-lime-400)'} label="Rest remaining">
          <div>
            <p className="num text-3xl font-bold" aria-live="polite">{formatDuration(Math.ceil(timer.remainingSec))}</p>
            <p className="text-[11px] text-fg-subtle">{finished ? 'Time to lift!' : timer.running ? 'Resting…' : 'Ready'}</p>
          </div>
        </ProgressRing>
        <div className="flex flex-wrap justify-center gap-1.5">
          {PRESETS.map((p) => <Chip key={p} active={duration === p} onClick={() => { setDuration(p); timer.reset(); }}>{p}s</Chip>)}
        </div>
        <div className="flex gap-2">
          <Button onClick={() => (finished ? timer.reset(true) : timer.toggle())} icon={timer.running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}>
            {timer.running ? 'Pause' : finished ? 'Restart' : timer.elapsedSec > 0 ? 'Resume' : 'Start'}
          </Button>
          <Button variant="secondary" size="icon" onClick={() => timer.reset()} aria-label="Reset timer"><RotateCcw className="h-4 w-4" /></Button>
        </div>
      </div>
    </Card>
  );
}
