import { AnimatePresence, motion } from 'framer-motion';
import { Check, CheckCircle2, ChevronLeft, ChevronRight, Clock, Flame, Pause, Play, Plus, SearchX, SkipForward, Trophy, X, Zap } from 'lucide-react';
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { EmptyState, Stepper } from '@/components/ui/Feedback';
import { Modal } from '@/components/ui/Modal';
import { ProgressBar, ProgressRing } from '@/components/ui/ProgressRing';
import { Tag } from '@/components/ui/Chip';
import { celebrate } from '@/components/ui/Celebration';
import { ExerciseArt } from '@/components/ExerciseArt';
import { Logo } from '@/components/layout/Logo';
import { EQUIPMENT_LABELS, MUSCLE_LABELS, getExercise } from '@/data/catalog';
import { allSetsDone, completedSetCount, createPlayerReducer, initialPlayerState } from '@/features/player/playerReducer';
import { sessionFromPlayer } from '@/features/player/buildSession';
import { useWorkoutLookup } from '@/hooks/useFitnessData';
import { useTimer } from '@/hooks/useTimer';
import { useBeep } from '@/hooks/useBeep';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAppStore } from '@/store/useAppStore';
import { formatDuration, formatMinutes } from '@/lib/date';
import { totalSets } from '@/lib/workoutMath';
import { cn } from '@/lib/cn';
import type { Workout, WorkoutSession } from '@/types';

export default function WorkoutPlayerPage() {
  const [params] = useSearchParams();
  const workout = useWorkoutLookup()(params.get('id'));
  useDocumentTitle(workout ? `Playing: ${workout.name}` : 'Workout player');
  if (!workout) {
    return (
      <div className="grid min-h-dvh place-items-center p-6">
        <EmptyState icon={<SearchX className="h-6 w-6" />} title="Choose a workout to start" description="The workout player needs a workout. Pick one from the library or your plan."
          action={<Link to="/workouts"><Button>Browse workouts</Button></Link>} />
      </div>
    );
  }
  return <Player key={workout.id} workout={workout} />;
}

function Player({ workout }: { workout: Workout }) {
  const navigate = useNavigate();
  const beep = useBeep();
  const addSession = useAppStore((s) => s.addSession);
  const weightKg = useAppStore((s) => s.profile?.weightKg ?? 70);
  const reducer = useMemo(() => createPlayerReducer(workout), [workout]);
  const [state, dispatch] = useReducer(reducer, initialPlayerState);
  const [exitOpen, setExitOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [saved, setSaved] = useState<WorkoutSession | null>(null);

  const item = workout.exercises[state.index];
  const ex = getExercise(item.exerciseId)!;
  const isTimed = ex.mode === 'time';
  const loggedForEx = state.logs[item.exerciseId]?.length ?? 0;
  const exerciseDone = loggedForEx >= item.sets;
  const everythingDone = allSetsDone(state, workout);
  const total = totalSets(workout.exercises);
  const completed = completedSetCount(state);
  const counting = state.status === 'active' && (state.phase === 'rest' || (isTimed && !exerciseDone));

  // Set inputs for rep-based sets
  const [reps, setReps] = useState(item.reps);
  const [weight, setWeight] = useState(0);
  const lastWeight = useRef<Record<string, number>>({});
  useEffect(() => {
    setReps(item.reps);
    setWeight(lastWeight.current[item.exerciseId] ?? 0);
  }, [item.exerciseId, item.reps, state.setIdx]);

  const session = useTimer({ mode: 'stopwatch' });
  const phaseDuration = state.phase === 'rest' ? state.restSec : isTimed ? item.durationSec : 0;
  const onPhaseComplete = useCallback(() => {
    if (state.phase === 'rest') { beep(988, 180, 2); dispatch({ type: 'REST_DONE' }); }
    else if (isTimed) { beep(1318, 260, 1); dispatch({ type: 'LOG_SET', log: { reps: 0, weightKg: 0, durationSec: item.durationSec } }); }
  }, [state.phase, isTimed, item.durationSec, beep]);
  const countdown = useTimer({ mode: 'countdown', durationSec: phaseDuration, onComplete: onPhaseComplete });

  // Reset the phase timer whenever the step changes.
  const stepKey = `${state.status}-${state.phase}-${state.index}-${state.setIdx}`;
  useEffect(() => {
    countdown.reset(counting && !state.paused);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepKey]);

  // Pause / resume both clocks together.
  useEffect(() => {
    if (state.status !== 'active') return;
    if (state.paused) { session.pause(); countdown.pause(); }
    else { session.start(); if (counting && countdown.remainingSec > 0) countdown.start(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.paused, state.status]);

  // Warn before closing the tab mid-workout.
  useEffect(() => {
    if (state.status !== 'active') return;
    const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [state.status]);

  // Keyboard: space = pause/resume, arrows = navigate.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.code === 'Space' && state.status === 'active') { e.preventDefault(); dispatch({ type: 'TOGGLE_PAUSE' }); }
      if (e.key === 'ArrowRight') dispatch({ type: 'GOTO', index: state.index + 1 });
      if (e.key === 'ArrowLeft') dispatch({ type: 'GOTO', index: state.index - 1 });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state.status, state.index]);

  const start = () => { dispatch({ type: 'START' }); beep(660, 120, 1); };
  const logSet = () => {
    if (!isTimed) lastWeight.current[item.exerciseId] = weight;
    dispatch({ type: 'LOG_SET', log: isTimed ? { reps: 0, weightKg: 0, durationSec: Math.round(countdown.elapsedSec) || item.durationSec } : { reps, weightKg: weight, durationSec: 0 } });
  };
  const finish = () => {
    setFinishOpen(false);
    if (completed === 0) { navigate(-1); return; }
    const s = sessionFromPlayer(workout, state, session.elapsedSec, weightKg);
    dispatch({ type: 'FINISH' });
    session.pause(); countdown.pause();
    addSession(s);
    setSaved(s);
    beep(1046, 160, 3);
    celebrate({ title: 'Workout complete!', subtitle: `${workout.name}: ${s.completedSets}/${s.totalSets} sets done.`, xp: s.xp });
  };
  const requestFinish = () => (everythingDone ? finish() : setFinishOpen(true));
  const exit = () => (state.status === 'active' && completed > 0 ? setExitOpen(true) : navigate(-1));

  if (saved) return <Summary workout={workout} session={saved} />;

  const nextItem = state.phase === 'rest' ? item : workout.exercises[state.index + 1];
  const nextEx = nextItem && getExercise(nextItem.exerciseId);
  const usesWeight = ex.equipment.some((e) => ['dumbbells', 'barbell', 'kettlebell', 'machine'].includes(e));

  return (
    <div className=" flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-ink-950/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <button onClick={exit} className="grid h-10 w-10 place-items-center rounded-xl text-fg-muted hover:bg-white/5 hover:text-fg" aria-label="Exit workout"><X className="h-5 w-5" /></button>
          <div className="hidden sm:block"><Logo compact /></div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display font-semibold">{workout.name}</p>
            <p className="num text-xs text-fg-subtle">{completed}/{total} sets · Exercise {state.index + 1} of {workout.exercises.length}</p>
          </div>
          <div className="num flex items-center gap-1.5 rounded-xl bg-white/[0.05] px-3 py-2 text-sm font-semibold" aria-label="Workout time">
            <Clock className="h-4 w-4 text-accent-ink" /> {formatDuration(session.elapsedSec)}
          </div>
          {state.status === 'active' && (
            <Button variant="secondary" size="icon" onClick={() => dispatch({ type: 'TOGGLE_PAUSE' })} aria-label={state.paused ? 'Resume' : 'Pause'}>
              {state.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </Button>
          )}
        </div>
        <ProgressBar value={completed / total} height={3} className="rounded-none" />
      </header>

      <main className="mx-auto grid w-full max-w-[1600px] flex-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_340px] lg:px-8">
        <div className="flex flex-col gap-5">
          <AnimatePresence mode="wait">
            <motion.section key={`${state.index}-${state.phase}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}
              className="card overflow-hidden p-0">
              {state.phase === 'rest' && state.status === 'active' ? (
                <div className="flex flex-col items-center gap-6 p-8 text-center sm:p-12">
                  <p className="eyebrow text-series-blue">Rest</p>
                  <ProgressRing value={countdown.remainingSec / Math.max(1, state.restSec)} size={220} stroke={14} color="var(--color-series-blue)" label="Rest remaining">
                    <div>
                      <p className="num text-6xl font-bold" aria-live="polite">{Math.ceil(countdown.remainingSec)}</p>
                      <p className="text-xs text-fg-subtle">seconds</p>
                    </div>
                  </ProgressRing>
                  {nextEx && <p className="text-fg-muted">Up next: <span className="font-semibold text-fg">{nextEx.name}</span> · set {state.setIdx + 1} of {nextItem.sets}</p>}
                  <div className="flex gap-2">
                    <Button variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => { dispatch({ type: 'ADD_REST', sec: 15 }); }}>15s</Button>
                    <Button icon={<SkipForward className="h-4 w-4" />} onClick={() => dispatch({ type: 'REST_DONE' })}>Skip rest</Button>
                  </div>
                </div>
              ) : (
                <div className="grid gap-0 md:grid-cols-[260px_1fr]">
                  <ExerciseArt group={ex.muscleGroup} className="h-44 rounded-none md:h-full" iconClass="h-16 w-16" label={`${ex.name} illustration`} />
                  <div className="p-6 sm:p-8">
                    <div className="mb-2 flex flex-wrap gap-1.5"><Tag tone="lime">{MUSCLE_LABELS[ex.muscleGroup]}</Tag>{ex.equipment.map((e) => <Tag key={e}>{EQUIPMENT_LABELS[e]}</Tag>)}</div>
                    <h1 className="font-display text-4xl font-bold uppercase leading-none sm:text-5xl">{ex.name}</h1>
                    <p className="num mt-1 text-fg-muted">
                      {exerciseDone ? 'All sets complete' : `Set ${state.setIdx + 1} of ${item.sets}`} · {isTimed ? `${item.durationSec}s` : `${item.reps} reps`} · {item.restSec}s rest
                    </p>
                    <ol className="mt-5 space-y-2">
                      {ex.instructions.map((s, i) => (
                        <li key={s} className="flex gap-3 text-sm text-fg-muted"><span className="num grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/[0.06] text-xs font-bold">{i + 1}</span>{s}</li>
                      ))}
                    </ol>
                    {ex.tips[0] && <p className="mt-4 rounded-xl bg-lime-400/[0.06] px-3 py-2 text-xs text-accent-ink">{ex.tips[0]}</p>}
                  </div>
                </div>
              )}
            </motion.section>
          </AnimatePresence>

          {state.phase === 'work' && (
            <section className="card p-5 sm:p-6">
              {state.status === 'ready' ? (
                <div className="flex flex-col items-center gap-4 py-4 text-center">
                  <p className="text-fg-muted">{workout.exercises.length} exercises · {total} sets · about {workout.durationMin} minutes</p>
                  <Button size="lg" className="w-full max-w-xs" icon={<Play className="h-5 w-5 fill-current" />} onClick={start}>Start workout</Button>
                  <p className="text-xs text-fg-subtle">Tip: press Space to pause, ← → to switch exercises.</p>
                </div>
              ) : everythingDone ? (
                <div className="flex flex-col items-center gap-3 py-4 text-center">
                  <CheckCircle2 className="h-12 w-12 text-accent-ink" />
                  <p className="font-display text-xl font-semibold">Every set done. Great job!</p>
                  <Button size="lg" icon={<Trophy className="h-5 w-5" />} onClick={finish}>Complete workout</Button>
                </div>
              ) : exerciseDone ? (
                <div className="flex flex-col items-center gap-3 py-4 text-center">
                  <CheckCircle2 className="h-10 w-10 text-accent-ink" />
                  <p className="text-fg-muted">This exercise is complete.</p>
                  <div className="flex gap-2">
                    <Button variant="secondary" onClick={logSet}>Log an extra set</Button>
                    <Button onClick={() => dispatch({ type: 'GOTO', index: workout.exercises.findIndex((it) => (state.logs[it.exerciseId]?.length ?? 0) < it.sets) })}>Go to next unfinished</Button>
                  </div>
                </div>
              ) : isTimed ? (
                <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-between">
                  <ProgressRing value={countdown.remainingSec / Math.max(1, item.durationSec)} size={150} stroke={11} label="Time remaining">
                    <div><p className="num text-4xl font-bold" aria-live="polite">{Math.ceil(countdown.remainingSec)}</p><p className="text-[11px] text-fg-subtle">{state.paused ? 'paused' : 'seconds'}</p></div>
                  </ProgressRing>
                  <div className="flex flex-col items-center gap-2 sm:items-end">
                    <p className="text-sm text-fg-muted">{state.paused ? 'Paused. Resume when ready.' : 'Keep going! The set logs automatically.'}</p>
                    <Button size="lg" icon={<Check className="h-5 w-5" />} onClick={logSet}>Finish set early</Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex flex-wrap gap-5">
                    <div>
                      <p className="mb-1.5 text-xs font-medium text-fg-muted">Reps completed</p>
                      <Stepper label="reps" value={reps} onChange={setReps} min={0} max={100} />
                    </div>
                    {usesWeight && (
                      <div>
                        <p className="mb-1.5 text-xs font-medium text-fg-muted">Weight</p>
                        <Stepper label="weight" value={weight} onChange={setWeight} step={2.5} min={0} max={300} format={(v) => `${v} kg`} />
                      </div>
                    )}
                  </div>
                  <Button size="lg" icon={<Check className="h-5 w-5" />} onClick={logSet} disabled={state.paused}>Complete set {state.setIdx + 1}</Button>
                </div>
              )}
            </section>
          )}

          <div className="flex items-center justify-between gap-2">
            <Button variant="outline" icon={<ChevronLeft className="h-4 w-4" />} disabled={state.index === 0} onClick={() => dispatch({ type: 'GOTO', index: state.index - 1 })}>Previous</Button>
            {state.status === 'active' && <Button variant="ghost" onClick={requestFinish} icon={<Trophy className="h-4 w-4" />}>Complete workout</Button>}
            <Button variant="outline" disabled={state.index >= workout.exercises.length - 1} onClick={() => dispatch({ type: 'GOTO', index: state.index + 1 })}>Next <ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>

        <aside className="card h-fit p-4 lg:sticky lg:top-24">
          <p className="eyebrow mb-3 px-1">Workout</p>
          <ol className="space-y-1">
            {workout.exercises.map((it, i) => {
              const e = getExercise(it.exerciseId)!;
              const n = state.logs[it.exerciseId]?.length ?? 0;
              const current = i === state.index;
              return (
                <li key={it.exerciseId}>
                  <button onClick={() => dispatch({ type: 'GOTO', index: i })}
                    className={cn('flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition', current ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]')}>
                    <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold', n >= it.sets ? 'bg-lime-400 text-on-accent' : current ? 'bg-lime-400/15 text-accent-ink' : 'bg-white/[0.05] text-fg-subtle')}>
                      {n >= it.sets ? <Check className="h-3.5 w-3.5" /> : i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn('block truncate text-sm', current ? 'font-semibold' : 'text-fg-muted')}>{e.name}</span>
                      <span className="num block text-[11px] text-fg-subtle">{n}/{it.sets} sets</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </aside>
      </main>

      <Modal open={finishOpen} onClose={() => setFinishOpen(false)} title="Finish workout early?" size="sm"
        description={completed === 0 ? "You haven't completed any sets, so nothing will be saved." : `You've completed ${completed} of ${total} sets. We'll save what you've done.`}
        footer={<><Button variant="ghost" onClick={() => setFinishOpen(false)}>Keep going</Button><Button onClick={finish}>{completed === 0 ? 'Exit' : 'Save & finish'}</Button></>}>
        <ProgressBar value={completed / total} />
      </Modal>
      <Modal open={exitOpen} onClose={() => setExitOpen(false)} title="Leave this workout?" size="sm" description="Your progress in this session will be lost unless you save it."
        footer={<><Button variant="ghost" onClick={() => navigate(-1)}>Discard</Button><Button onClick={() => { setExitOpen(false); finish(); }}>Save & exit</Button></>}>
        <p className="text-sm text-fg-muted">{completed} sets completed so far.</p>
      </Modal>
    </div>
  );
}

function Summary({ workout, session }: { workout: Workout; session: WorkoutSession }) {
  return (
    <div className=" grid min-h-dvh place-items-center p-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card w-full max-w-lg p-8 text-center">
        <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-lime-400 text-on-accent"><Trophy className="h-8 w-8" /></div>
        <p className="eyebrow">Session saved</p>
        <h1 className="mt-1 font-display text-3xl font-bold">{workout.name}</h1>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { icon: Clock, label: 'Time', value: formatMinutes(session.durationSec) },
            { icon: Flame, label: 'Calories', value: `${session.calories}` },
            { icon: Check, label: 'Sets', value: `${session.completedSets}/${session.totalSets}` },
            { icon: Zap, label: 'XP', value: `+${session.xp}` },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl bg-white/[0.04] p-3">
              <s.icon className="mx-auto mb-1 h-4 w-4 text-accent-ink" />
              <p className="num text-lg font-bold">{s.value}</p>
              <p className="text-[11px] text-fg-subtle">{s.label}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-col gap-2 sm:flex-row">
          <Link to="/dashboard" className="flex-1"><Button className="w-full" size="lg">Back to dashboard</Button></Link>
          <Link to="/challenges" className="flex-1"><Button className="w-full" size="lg" variant="outline">View challenges</Button></Link>
        </div>
      </motion.div>
    </div>
  );
}
