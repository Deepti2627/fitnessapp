import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Circle, Clock, Droplet, Flame, Footprints, Minus, Play, Plus, Trophy, Zap } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useShallow } from 'zustand/react/shallow';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ActivityRings, ProgressBar } from '@/components/ui/ProgressRing';
import { EmptyState } from '@/components/ui/Feedback';
import { Tag } from '@/components/ui/Chip';
import { toast } from '@/components/ui/Toast';
import { ExerciseArt } from '@/components/ExerciseArt';
import { StepsModal } from '@/features/dashboard/StepsModal';
import { WeeklyActivityChart } from '@/features/dashboard/WeeklyActivityChart';
import { MotivationCard } from '@/features/dashboard/MotivationCard';
import { LevelMeter } from '@/features/workouts/WorkoutCard';
import { useAppStore } from '@/store/useAppStore';
import { useChallenges, useDayNutrition, useDayStats, useStreak, useXp } from '@/hooks/useFitnessData';
import { useToday } from '@/hooks/useToday';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { recommendToday } from '@/lib/recommendation';
import { formatMinutes, fromKey, greeting } from '@/lib/date';
import { clampPct } from '@/lib/fitness';
import { MUSCLE_LABELS } from '@/data/catalog';
import { sessionsThisWeek } from '@/lib/stats';
import { cn } from '@/lib/cn';

const fade = (i: number) => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay: i * 0.05, duration: 0.45, ease: [0.22, 1, 0.36, 1] as const } });

const RING = { move: 'var(--color-series-orange)', exercise: 'var(--color-series-blue)', steps: 'var(--color-lime-400)', water: 'var(--color-series-aqua)' };

function StatTile({ icon, label, value, unit, goal, pct, color, ink, action, i }: {
  icon: ReactNode; label: string; value: string; unit: string; goal: string; pct: number; color: string; ink: string; action?: ReactNode; i: number;
}) {
  return (
    <motion.div {...fade(i)} className="card card-hover flex flex-col p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-xl" style={{ background: `color-mix(in srgb, ${color} 18%, transparent)`, color: ink }}>{icon}</span>
        {action}
      </div>
      <p className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">{label}</p>
      <p className="num mt-1 text-[30px] font-bold leading-none sm:text-[40px]">{value}<span className="ml-1 text-sm font-medium text-fg-subtle sm:text-base">{unit}</span></p>
      <ProgressBar value={pct} color={color} className="mt-3 sm:mt-4" height={8} />
      <p className="mt-2 flex justify-between gap-2 text-[11px] text-fg-subtle sm:text-xs"><span className="truncate">Goal {goal}</span><span className="num font-semibold text-fg-muted">{Math.round(pct * 100)}%</span></p>
    </motion.div>
  );
}

const iconBtn = 'grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-xl border border-border bg-ink-800 text-fg-muted transition hover:text-fg active:scale-95 disabled:opacity-30';

export default function Dashboard() {
  useDocumentTitle('Dashboard');
  const today = useToday();
  const { profile, goals, sessions, plan } = useAppStore(useShallow((s) => ({ profile: s.profile!, goals: s.goals, sessions: s.sessions, plan: s.plan })));
  const addWater = useAppStore((s) => s.addWater);
  const stats = useDayStats();
  const { totals } = useDayNutrition(today);
  const streak = useStreak();
  const { level, title, xpIntoLevel, xpForNext, progress } = useXp();
  const challenges = useChallenges();
  const [stepsOpen, setStepsOpen] = useState(false);
  const rec = useMemo(() => recommendToday(profile, sessions, plan, fromKey(today)), [profile, sessions, plan, today]);
  const recent = useMemo(() => [...sessions].sort((a, b) => b.completedAt.localeCompare(a.completedAt)).slice(0, 5), [sessions]);
  const weekCount = sessionsThisWeek(sessions).length;

  const dailyGoals = [
    { label: 'Steps', done: stats.steps >= goals.steps, detail: `${stats.steps.toLocaleString()} / ${goals.steps.toLocaleString()}` },
    { label: 'Move', done: stats.caloriesBurned >= goals.caloriesBurned, detail: `${stats.caloriesBurned} / ${goals.caloriesBurned} kcal` },
    { label: 'Exercise', done: stats.activeMinutes >= goals.activeMinutes, detail: `${stats.activeMinutes} / ${goals.activeMinutes} min` },
    { label: 'Water', done: stats.waterMl >= goals.waterMl, detail: `${(stats.waterMl / 1000).toFixed(2)} / ${(goals.waterMl / 1000).toFixed(2)} L` },
    { label: 'Protein', done: totals.protein >= goals.proteinG, detail: `${Math.round(totals.protein)} / ${goals.proteinG} g` },
  ];
  const goalsDone = dailyGoals.filter((g) => g.done).length;
  const activeChallenges = challenges.filter((c) => !c.claimed).sort((a, b) => Number(b.complete) - Number(a.complete) || b.pct - a.pct).slice(0, 3);
  const logWater = () => { addWater(today, 250); toast('+250 ml water logged'); };

  return (
    <div className="space-y-5">
      <motion.header {...fade(0)} className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow mb-2">{fromKey(today).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="font-display text-[40px] font-bold uppercase leading-[0.95] sm:text-[52px]">{greeting()},<br className="sm:hidden" /> <span className="text-accent-ink">{profile.name}</span></h1>
          <p className="mt-2 text-sm text-fg-muted">{goalsDone === dailyGoals.length ? 'Every daily goal complete. Outstanding work.' : `${goalsDone} of ${dailyGoals.length} daily goals done. Let's keep moving.`}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Button variant="outline" icon={<Droplet className="h-4 w-4 text-series-aqua" />} onClick={logWater}>+250 ml</Button>
          <Button variant="outline" icon={<Footprints className="h-4 w-4 text-accent-ink" />} onClick={() => setStepsOpen(true)}>Log steps</Button>
        </div>
      </motion.header>

      <div className="grid gap-5 lg:grid-cols-[1.05fr_1fr]">
        <motion.div {...fade(1)} className="card grid items-center gap-6 p-6 sm:grid-cols-[auto_1fr]">
          <div className="mx-auto">
            <ActivityRings size={196} stroke={18} rings={[
              { value: clampPct(stats.caloriesBurned, goals.caloriesBurned), color: RING.move, label: 'Move' },
              { value: clampPct(stats.activeMinutes, goals.activeMinutes), color: RING.exercise, label: 'Exercise' },
              { value: clampPct(stats.steps, goals.steps), color: RING.steps, label: 'Steps' },
            ]} />
          </div>
          <div className="space-y-3">
            <p className="eyebrow">Activity rings</p>
            {[
              { label: 'Move', value: `${stats.caloriesBurned}`, goal: `/${goals.caloriesBurned} kcal`, color: RING.move, pct: clampPct(stats.caloriesBurned, goals.caloriesBurned) },
              { label: 'Exercise', value: `${stats.activeMinutes}`, goal: `/${goals.activeMinutes} min`, color: RING.exercise, pct: clampPct(stats.activeMinutes, goals.activeMinutes) },
              { label: 'Steps', value: stats.steps.toLocaleString(), goal: `/${goals.steps.toLocaleString()}`, color: RING.steps, pct: clampPct(stats.steps, goals.steps) },
            ].map((r) => (
              <div key={r.label} className="flex items-center gap-3 rounded-xl bg-ink-800 px-3 py-2.5">
                <span className="h-8 w-1.5 rounded-full" style={{ background: r.color }} />
                <div className="flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">{r.label}</p>
                  <p className="num text-2xl leading-tight">{r.value}<span className="text-sm font-medium text-fg-subtle">{r.goal}</span></p>
                </div>
                <span className="num text-sm text-fg-muted">{Math.round(r.pct * 100)}%</span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div {...fade(2)} className="card group flex flex-col overflow-hidden">
          <div className="relative">
            <ExerciseArt group={rec.workout.focus[0] ?? 'full_body'} variant="banner" className="h-36 rounded-none" />
            <div className="absolute right-3 top-3 flex gap-2">
              {rec.doneToday && <span className="inline-flex items-center gap-1 rounded-full bg-ink-850 px-2.5 py-1 text-[11px] font-bold uppercase text-accent-ink"><CheckCircle2 className="h-3.5 w-3.5" /> Done today</span>}
              <LevelMeter level={rec.workout.level} />
            </div>
          </div>
          <div className="flex flex-1 flex-col p-6">
            <p className="eyebrow">{rec.isRestDay ? 'Recovery day' : "Today's workout"}</p>
            <h2 className="mt-1 font-display text-[32px] font-bold uppercase leading-none">{rec.workout.name}</h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Tag><Clock className="h-3 w-3" /> {rec.workout.durationMin} min</Tag>
              <Tag>{rec.workout.exercises.length} exercises</Tag>
              {rec.workout.focus.slice(0, 2).map((f) => <Tag key={f}>{MUSCLE_LABELS[f]}</Tag>)}
            </div>
            <p className="mt-3 flex-1 text-sm text-fg-muted">{rec.reason}</p>
            <div className="mt-5 flex gap-2">
              <Link to={`/workout-player?id=${rec.workout.id}`} className="flex-1"><Button className="w-full" size="lg" icon={<Play className="h-4 w-4 fill-current" />}>Start workout</Button></Link>
              <Link to={`/workouts/${rec.workout.id}`}><Button size="lg" variant="outline">Details</Button></Link>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <motion.div {...fade(3)}>
          <MotivationCard name={profile.name} streak={streak} workedOutToday={stats.workouts > 0} stepsPct={clampPct(stats.steps, goals.steps)} />
        </motion.div>
        <motion.div {...fade(4)} className="card grid grid-cols-2 gap-4 p-5">
          <div className="flex flex-col justify-between rounded-xl bg-series-orange/12 p-4">
            <Flame className="h-6 w-6 text-orange-ink" />
            <div>
              <p className="num mt-3 text-4xl leading-none">{streak}</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-fg-muted">Day streak</p>
            </div>
          </div>
          <div className="flex flex-col justify-between rounded-xl bg-lime-400/15 p-4">
            <Zap className="h-6 w-6 text-accent-ink" />
            <div>
              <p className="num mt-3 text-4xl leading-none">{level}</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-fg-muted">Level · {title}</p>
            </div>
          </div>
          <div className="col-span-2">
            <div className="mb-1.5 flex justify-between text-xs text-fg-subtle"><span>{weekCount} of {goals.workoutsPerWeek} workouts this week</span><span className="num">{xpIntoLevel}/{xpForNext} XP</span></div>
            <ProgressBar value={progress} height={8} />
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatTile i={5} icon={<Footprints className="h-4 w-4" />} label="Steps" value={stats.steps.toLocaleString()} unit="" goal={goals.steps.toLocaleString()} pct={clampPct(stats.steps, goals.steps)} color={RING.steps} ink="var(--color-accent-ink)"
          action={<button onClick={() => setStepsOpen(true)} className={iconBtn} aria-label="Log steps"><Plus className="h-4 w-4" /></button>} />
        <StatTile i={6} icon={<Flame className="h-4 w-4" />} label="Calories burned" value={String(stats.caloriesBurned)} unit="kcal" goal={`${goals.caloriesBurned} kcal`} pct={clampPct(stats.caloriesBurned, goals.caloriesBurned)} color={RING.move} ink="var(--color-orange-ink)" />
        <StatTile i={7} icon={<Clock className="h-4 w-4" />} label="Workout time" value={String(stats.activeMinutes)} unit="min" goal={`${goals.activeMinutes} min`} pct={clampPct(stats.activeMinutes, goals.activeMinutes)} color={RING.exercise} ink="var(--color-blue-ink)" />
        <StatTile i={8} icon={<Droplet className="h-4 w-4" />} label="Water" value={(stats.waterMl / 1000).toFixed(2)} unit="L" goal={`${(goals.waterMl / 1000).toFixed(1)} L`} pct={clampPct(stats.waterMl, goals.waterMl)} color={RING.water} ink="var(--color-green-ink)"
          action={
            <div className="flex gap-1.5">
              <button onClick={() => addWater(today, -250)} disabled={stats.waterMl <= 0} className={iconBtn} aria-label="Remove 250 ml water"><Minus className="h-4 w-4" /></button>
              <button onClick={logWater} className={iconBtn} aria-label="Add 250 ml water"><Plus className="h-4 w-4" /></button>
            </div>
          } />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <WeeklyActivityChart />
        <Card className="flex flex-col">
          <CardHeader icon={<CheckCircle2 className="h-4 w-4" />} title="Daily goals" subtitle={`${goalsDone} of ${dailyGoals.length} complete`} />
          <ProgressBar value={goalsDone / dailyGoals.length} height={8} className="mb-4" />
          <ul className="flex-1 space-y-1.5">
            {dailyGoals.map((g) => (
              <li key={g.label} className={cn('flex items-center justify-between rounded-xl px-3 py-2.5 text-sm', g.done ? 'bg-lime-400/12' : 'bg-ink-800')}>
                <span className="flex items-center gap-2.5">
                  {g.done ? <CheckCircle2 className="h-[18px] w-[18px] text-accent-ink" /> : <Circle className="h-[18px] w-[18px] text-fg-subtle" />}
                  <span className={g.done ? 'font-semibold' : 'text-fg-muted'}>{g.label}</span>
                </span>
                <span className="num text-xs text-fg-muted">{g.detail}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader icon={<Clock className="h-4 w-4" />} title="Recent workouts" subtitle={`${sessions.length} completed in total`} action={<Link to="/progress" className="text-xs font-bold text-accent-ink hover:underline">View history</Link>} />
          {recent.length === 0 ? (
            <EmptyState icon={<Flame className="h-6 w-6" />} title="No workouts yet" description="Complete your first workout and it'll show up here." action={<Link to="/workouts"><Button size="sm">Browse workouts</Button></Link>} />
          ) : (
            <ul className="space-y-2">
              {recent.map((s) => (
                <li key={s.id} className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-ink-800">
                  <ExerciseArt group={s.focus[0] ?? 'full_body'} className="h-12 w-12 shrink-0" iconClass="h-5 w-5" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{s.workoutName}</p>
                    <p className="text-xs text-fg-subtle">{new Date(s.completedAt).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })} · {s.focus.slice(0, 2).map((f) => MUSCLE_LABELS[f]).join(', ')}</p>
                  </div>
                  <div className="text-right">
                    <p className="num text-base">{formatMinutes(s.durationSec)}</p>
                    <p className="num text-xs text-orange-ink">{s.calories} kcal</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader icon={<Trophy className="h-4 w-4" />} title="Challenges" subtitle="Earn XP by completing them" action={<Link to="/challenges" className="text-xs font-bold text-accent-ink hover:underline">All</Link>} />
          {activeChallenges.length === 0 ? (
            <EmptyState icon={<Trophy className="h-6 w-6" />} title="All claimed!" description="You've claimed every challenge available right now." />
          ) : (
            <ul className="space-y-4">
              {activeChallenges.map((c) => (
                <li key={c.key}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                    <span className="truncate font-semibold">{c.def.title}</span>
                    <span className="num shrink-0 rounded-full bg-lime-400/15 px-2 py-0.5 text-xs text-accent-ink">+{c.def.xp} XP</span>
                  </div>
                  <ProgressBar value={c.pct} height={8} />
                  <p className="num mt-1 text-[11px] text-fg-subtle">{c.complete ? 'Ready to claim!' : `${Math.min(c.value, c.def.target).toLocaleString()} / ${c.def.target.toLocaleString()} ${c.def.unit}`}</p>
                </li>
              ))}
              <Link to="/challenges" className="flex items-center gap-1 text-xs font-bold text-fg-muted hover:text-fg">Claim rewards <ArrowRight className="h-3 w-3" /></Link>
            </ul>
          )}
        </Card>
      </div>

      <StepsModal open={stepsOpen} onClose={() => setStepsOpen(false)} date={today} />
    </div>
  );
}
