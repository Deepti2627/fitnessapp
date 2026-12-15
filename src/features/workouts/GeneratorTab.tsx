import { AnimatePresence, motion } from 'framer-motion';
import { CalendarCheck, Clock, Dices, Play, Save, Sparkles, Wand2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Chip, Segmented, Tag } from '@/components/ui/Chip';
import { Card } from '@/components/ui/Card';
import { toast } from '@/components/ui/Toast';
import { ExerciseArt } from '@/components/ExerciseArt';
import { DaysPicker } from '@/features/profile/ProfileFields';
import { toggle } from '@/features/profile/profileForm';
import { EQUIPMENT_LABELS, EQUIPMENT_LIST, GOAL_LABELS, GOALS, LEVEL_LABELS, LEVELS, MUSCLE_GROUPS, MUSCLE_LABELS, getExercise } from '@/data/catalog';
import { generateDailyWorkout, generatePlan, validateInput } from '@/lib/workoutGenerator';
import { useAppStore } from '@/store/useAppStore';
import type { GeneratorInput, Workout, WorkoutPlan } from '@/types';
import { PlanDays } from './PlanTab';

const DURATIONS = [15, 20, 30, 45, 60, 75, 90];

function Section({ title, children, hint }: { title: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-fg-subtle">{title}</p>
      {children}
      {hint && <p className="mt-2 text-xs text-fg-subtle">{hint}</p>}
    </div>
  );
}

function WorkoutPreview({ workout }: { workout: Workout }) {
  return (
    <ol className="divide-y divide-white/[0.05]">
      {workout.exercises.map((it, i) => {
        const ex = getExercise(it.exerciseId)!;
        return (
          <li key={it.exerciseId} className="flex items-center gap-3 py-2.5">
            <span className="num w-5 text-xs text-fg-subtle">{i + 1}</span>
            <ExerciseArt group={ex.muscleGroup} className="h-9 w-9 shrink-0 rounded-lg" iconClass="h-4 w-4" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{ex.name}</p>
              <p className="text-xs text-fg-subtle">{MUSCLE_LABELS[ex.muscleGroup]}</p>
            </div>
            <p className="num text-right text-xs text-fg-muted">{it.sets} × {it.reps ? `${it.reps} reps` : `${it.durationSec}s`}<br /><span className="text-fg-subtle">{it.restSec}s rest</span></p>
          </li>
        );
      })}
    </ol>
  );
}

export function GeneratorTab({ onPlanSaved }: { onPlanSaved: () => void }) {
  const profile = useAppStore((s) => s.profile!);
  const setPlan = useAppStore((s) => s.setPlan);
  const saveWorkout = useAppStore((s) => s.saveWorkout);
  const [mode, setMode] = useState<'weekly' | 'daily'>('weekly');
  const [input, setInput] = useState<GeneratorInput>({
    goal: profile.goal, level: profile.level, equipment: profile.equipment, durationMin: DURATIONS.reduce((a, b) => (Math.abs(b - profile.sessionMinutes) < Math.abs(a - profile.sessionMinutes) ? b : a)),
    days: profile.workoutDays, targets: [],
  });
  const [salt, setSalt] = useState(0);
  const [plan, setPreviewPlan] = useState<WorkoutPlan | null>(null);
  const [daily, setDaily] = useState<Workout | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const set = (patch: Partial<GeneratorInput>) => { setInput((i) => ({ ...i, ...patch })); setErrors([]); };

  const generate = (nextSalt = salt) => {
    const errs = validateInput(mode === 'daily' ? { ...input, days: [new Date().getDay()] } : input);
    setErrors(errs);
    if (errs.length) return;
    if (mode === 'weekly') { setPreviewPlan(generatePlan(input, nextSalt)); setDaily(null); }
    else { setDaily(generateDailyWorkout({ ...input, days: [new Date().getDay()] }, nextSalt)); setPreviewPlan(null); }
  };
  const reshuffle = () => { const s = salt + 1; setSalt(s); generate(s); };

  return (
    <div className="grid gap-6 xl:grid-cols-[400px_1fr]">
      <Card className="h-fit space-y-6 xl:sticky xl:top-8">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-lime-400 text-on-accent"><Wand2 className="h-5 w-5" /></div>
          <div>
            <p className="font-display font-semibold">Smart Workout Generator</p>
            <p className="text-xs text-fg-subtle">Rule-based engine. Runs entirely on your device.</p>
          </div>
        </div>
        <Segmented value={mode} onChange={(m) => { setMode(m); setPreviewPlan(null); setDaily(null); }} className="w-full [&>button]:flex-1"
          options={[{ value: 'weekly', label: 'Weekly plan' }, { value: 'daily', label: "Today's workout" }]} />
        <Section title="Fitness goal">
          <div className="flex flex-wrap gap-2">{GOALS.map((g) => <Chip key={g} active={input.goal === g} onClick={() => set({ goal: g })}>{GOAL_LABELS[g]}</Chip>)}</div>
        </Section>
        <Section title="Experience level">
          <div className="flex flex-wrap gap-2">{LEVELS.map((l) => <Chip key={l} active={input.level === l} onClick={() => set({ level: l })}>{LEVEL_LABELS[l]}</Chip>)}</div>
        </Section>
        <Section title="Available equipment" hint="Bodyweight moves are always included.">
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT_LIST.filter((e) => e !== 'bodyweight').map((e) => <Chip key={e} active={input.equipment.includes(e)} onClick={() => set({ equipment: toggle(input.equipment, e) })}>{EQUIPMENT_LABELS[e]}</Chip>)}
          </div>
        </Section>
        <Section title="Workout duration">
          <div className="flex flex-wrap gap-2">{DURATIONS.map((d) => <Chip key={d} active={input.durationMin === d} onClick={() => set({ durationMin: d })}>{d} min</Chip>)}</div>
        </Section>
        {mode === 'weekly' && (
          <Section title="Workout days">
            <DaysPicker value={input.days} onChange={(days) => set({ days })} />
          </Section>
        )}
        <Section title="Target muscle groups (optional)" hint={input.targets.length ? 'These get extra priority.' : 'Leave empty for a balanced plan.'}>
          <div className="flex flex-wrap gap-2">{MUSCLE_GROUPS.map((m) => <Chip key={m} active={input.targets.includes(m)} onClick={() => set({ targets: toggle(input.targets, m) })}>{MUSCLE_LABELS[m]}</Chip>)}</div>
        </Section>
        {errors.length > 0 && <p className="text-sm text-danger" role="alert">{errors.join(' ')}</p>}
        <Button size="lg" className="w-full" icon={<Sparkles className="h-4 w-4" />} onClick={() => generate()}>
          Generate {mode === 'weekly' ? 'weekly plan' : 'workout'}
        </Button>
      </Card>

      <div className="min-w-0">
        <AnimatePresence mode="wait">
          {!plan && !daily && (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="card grid min-h-[420px] place-items-center p-10 text-center">
              <div>
                <motion.div animate={{ rotate: [0, 8, -8, 0] }} transition={{ repeat: Infinity, duration: 4 }} className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-lime-400/10 text-accent-ink"><Sparkles className="h-8 w-8" /></motion.div>
                <p className="font-display text-xl font-semibold">Your plan will appear here</p>
                <p className="mx-auto mt-2 max-w-sm text-sm text-fg-muted">Pick your options and hit generate. The engine selects exercises that match your equipment and level, sets volume and rest for your goal, and fits each session to your time.</p>
              </div>
            </motion.div>
          )}
          {plan && (
            <motion.div key={`plan-${plan.id}-${salt}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-display text-xl font-semibold">Your {GOAL_LABELS[plan.input.goal].toLowerCase()} plan</p>
                  <p className="text-sm text-fg-muted">{plan.days.filter((d) => d.workout).length} training days · ~{plan.input.durationMin} min each</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" icon={<Dices className="h-4 w-4" />} onClick={reshuffle}>Shuffle</Button>
                  <Button icon={<CalendarCheck className="h-4 w-4" />} onClick={() => { setPlan(plan); toast('Plan saved. It now drives your dashboard.'); onPlanSaved(); }}>Use this plan</Button>
                </div>
              </div>
              <PlanDays plan={plan} highlightToday={false} />
            </motion.div>
          )}
          {daily && (
            <motion.div key={`daily-${daily.id}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <Card>
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-xl font-semibold">{daily.name}</p>
                    <div className="mt-2 flex gap-1.5"><Tag><Clock className="h-3 w-3" /> {daily.durationMin} min</Tag><Tag>{LEVEL_LABELS[daily.level]}</Tag><Tag>{daily.exercises.length} exercises</Tag></div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="secondary" icon={<Dices className="h-4 w-4" />} onClick={reshuffle}>Shuffle</Button>
                    <Button variant="outline" icon={<Save className="h-4 w-4" />} onClick={() => { saveWorkout(daily); toast('Saved to your workouts'); }}>Save</Button>
                    <Link to={`/workout-player?id=${daily.id}`} onClick={() => saveWorkout(daily)}><Button icon={<Play className="h-4 w-4 fill-current" />}>Start</Button></Link>
                  </div>
                </div>
                <WorkoutPreview workout={daily} />
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
