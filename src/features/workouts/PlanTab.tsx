import { CalendarDays, Moon, Play, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';
import { Modal } from '@/components/ui/Modal';
import { Tag } from '@/components/ui/Chip';
import { toast } from '@/components/ui/Toast';
import { ExerciseArt } from '@/components/ExerciseArt';
import { GOAL_LABELS, LEVEL_LABELS, WEEKDAYS_LONG, getExercise } from '@/data/catalog';
import { cn } from '@/lib/cn';
import { useAppStore } from '@/store/useAppStore';
import type { WorkoutPlan } from '@/types';

export function PlanDays({ plan, highlightToday = true }: { plan: WorkoutPlan; highlightToday?: boolean }) {
  const todayDow = new Date().getDay();
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {plan.days.map((d) => {
        const isToday = highlightToday && d.weekday === todayDow;
        return (
          <div key={d.weekday} className={cn('card flex flex-col p-4', isToday && 'border-lime-400/40 ring-1 ring-lime-400/60', !d.workout && 'opacity-70')}>
            <div className="mb-3 flex items-center justify-between">
              <p className="eyebrow">{WEEKDAYS_LONG[d.weekday]}</p>
              {isToday && <Tag tone="lime">Today</Tag>}
            </div>
            {d.workout ? (
              <>
                <div className="flex items-center gap-3">
                  <ExerciseArt group={d.workout.focus[0] ?? 'full_body'} className="h-11 w-11 shrink-0 rounded-xl" iconClass="h-5 w-5" />
                  <div>
                    <p className="font-display font-semibold">{d.label}</p>
                    <p className="num text-xs text-fg-subtle">{d.workout.durationMin} min · {d.workout.exercises.length} exercises</p>
                  </div>
                </div>
                <ul className="mt-3 flex-1 space-y-1 text-xs text-fg-muted">
                  {d.workout.exercises.slice(0, 4).map((it) => (
                    <li key={it.exerciseId} className="flex justify-between gap-2">
                      <span className="truncate">{getExercise(it.exerciseId)?.name}</span>
                      <span className="num shrink-0 text-fg-subtle">{it.sets} × {it.reps || `${it.durationSec}s`}</span>
                    </li>
                  ))}
                  {d.workout.exercises.length > 4 && <li className="text-fg-subtle">+{d.workout.exercises.length - 4} more</li>}
                </ul>
                <div className="mt-4 flex gap-2">
                  <Link to={`/workout-player?id=${d.workout.id}`} className="flex-1"><Button size="sm" className="w-full" icon={<Play className="h-3.5 w-3.5 fill-current" />}>Start</Button></Link>
                  <Link to={`/workouts/${d.workout.id}`}><Button size="sm" variant="outline">View</Button></Link>
                </div>
              </>
            ) : (
              <div className="flex flex-1 items-center gap-3 py-2 text-fg-muted">
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-white/[0.04]"><Moon className="h-5 w-5" /></div>
                <div>
                  <p className="font-display font-semibold text-fg">Rest & recover</p>
                  <p className="text-xs">Walk, stretch, hydrate.</p>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function PlanTab({ onGenerate }: { onGenerate: () => void }) {
  const plan = useAppStore((s) => s.plan);
  const setPlan = useAppStore((s) => s.setPlan);
  const [confirm, setConfirm] = useState(false);

  if (!plan) {
    return (
      <EmptyState icon={<CalendarDays className="h-6 w-6" />} title="No weekly plan yet"
        description="Use the Smart Generator to build a personalised weekly plan from your goal, equipment and schedule."
        action={<Button icon={<Sparkles className="h-4 w-4" />} onClick={onGenerate}>Generate my plan</Button>} />
    );
  }
  const trainingDays = plan.days.filter((d) => d.workout).length;
  return (
    <div className="space-y-5">
      <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="eyebrow">Active plan</p>
          <p className="mt-1 font-display text-xl font-semibold">{GOAL_LABELS[plan.input.goal]} · {trainingDays} days / week</p>
          <p className="text-sm text-fg-muted">{LEVEL_LABELS[plan.input.level]} · ~{plan.input.durationMin} min sessions · created {new Date(plan.createdAt).toLocaleDateString()}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" icon={<Sparkles className="h-4 w-4" />} onClick={onGenerate}>Regenerate</Button>
          <Button variant="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setConfirm(true)}>Remove</Button>
        </div>
      </div>
      <PlanDays plan={plan} />
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Remove your plan?" description="Your workout history is kept. You can generate a new plan any time." size="sm"
        footer={<><Button variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button><Button variant="danger" onClick={() => { setPlan(null); setConfirm(false); toast('Plan removed', 'info'); }}>Remove plan</Button></>}>
        <p className="text-sm text-fg-muted">Your dashboard will go back to recommending workouts from the library.</p>
      </Modal>
    </div>
  );
}
