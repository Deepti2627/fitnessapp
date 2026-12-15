import { Dumbbell, Medal, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';
import { Modal } from '@/components/ui/Modal';
import { toast } from '@/components/ui/Toast';
import { ExerciseArt } from '@/components/ExerciseArt';
import { MUSCLE_LABELS, getExercise } from '@/data/catalog';
import { isoToKey, formatMinutes } from '@/lib/date';
import { personalRecords } from '@/lib/stats';
import { useAppStore } from '@/store/useAppStore';
import type { WorkoutSession } from '@/types';
import type { DateRange } from './range';

export function WorkoutHistory({ range }: { range: DateRange }) {
  const sessions = useAppStore((s) => s.sessions);
  const deleteSession = useAppStore((s) => s.deleteSession);
  const [limit, setLimit] = useState(8);
  const [confirm, setConfirm] = useState<WorkoutSession | null>(null);
  const list = useMemo(() => sessions.filter((s) => { const k = isoToKey(s.completedAt); return k >= range.from && k <= range.to; })
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt)), [sessions, range]);

  return (
    <Card>
      <CardHeader icon={<Dumbbell className="h-4 w-4" />} title="Workout history" subtitle={`${list.length} session${list.length === 1 ? '' : 's'} in this range`} />
      {list.length === 0 ? <EmptyState icon={<Dumbbell className="h-6 w-6" />} title="No workouts in this range" description="Pick a wider range or complete a workout." /> : (
        <>
          <ul className="divide-y divide-white/[0.05]">
            {list.slice(0, limit).map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-3">
                <ExerciseArt group={s.focus[0] ?? 'full_body'} className="h-10 w-10 shrink-0 rounded-xl" iconClass="h-4 w-4" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{s.workoutName}</p>
                  <p className="text-xs text-fg-subtle">{new Date(s.completedAt).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · {s.focus.slice(0, 2).map((f) => MUSCLE_LABELS[f]).join(', ')}</p>
                </div>
                <div className="num hidden text-right text-xs text-fg-muted sm:block">
                  <p className="font-semibold text-fg">{formatMinutes(s.durationSec)}</p>
                  <p>{s.calories} kcal · {s.completedSets}/{s.totalSets} sets</p>
                </div>
                <button onClick={() => setConfirm(s)} className="grid h-8 w-8 place-items-center rounded-lg text-fg-subtle hover:bg-danger/10 hover:text-danger" aria-label={`Delete ${s.workoutName} session`}><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
          {list.length > limit && <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={() => setLimit((l) => l + 10)}>Show more ({list.length - limit})</Button>}
        </>
      )}
      <Modal open={!!confirm} onClose={() => setConfirm(null)} title="Delete this workout?" size="sm" description="This removes it from your history, stats and XP. This can't be undone."
        footer={<><Button variant="ghost" onClick={() => setConfirm(null)}>Cancel</Button><Button variant="danger" onClick={() => { if (confirm) deleteSession(confirm.id); setConfirm(null); toast('Workout deleted', 'info'); }}>Delete</Button></>}>
        <p className="text-sm text-fg-muted">{confirm?.workoutName}</p>
      </Modal>
    </Card>
  );
}

export function PersonalRecords() {
  const sessions = useAppStore((s) => s.sessions);
  const records = useMemo(() => personalRecords(sessions).slice(0, 10), [sessions]);
  return (
    <Card>
      <CardHeader icon={<Medal className="h-4 w-4" />} title="Personal records" subtitle="Your best sets, all time" />
      {records.length === 0 ? <EmptyState icon={<Medal className="h-6 w-6" />} title="No records yet" description="Log sets in the workout player to start setting records." /> : (
        <ul className="space-y-2">
          {records.map((r) => {
            const ex = getExercise(r.exerciseId);
            if (!ex) return null;
            const best = r.bestWeightKg > 0 ? `${r.bestWeightKg} kg` : r.bestReps > 0 ? `${r.bestReps} reps` : `${r.bestDurationSec}s`;
            const sub = r.bestWeightKg > 0 ? `${r.bestReps} reps max` : ex.mode === 'time' ? 'longest hold' : 'most reps in a set';
            return (
              <li key={r.exerciseId} className="flex items-center gap-3 rounded-xl bg-white/[0.02] px-3 py-2.5">
                <ExerciseArt group={ex.muscleGroup} className="h-9 w-9 shrink-0 rounded-lg" iconClass="h-4 w-4" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{ex.name}</p>
                  <p className="text-[11px] text-fg-subtle">{sub} · {new Date(r.achievedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</p>
                </div>
                <p className="num text-sm font-bold text-accent-ink">{best}</p>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
