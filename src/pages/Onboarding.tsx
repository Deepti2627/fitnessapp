import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Droplet, Flame, Footprints, Target } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/layout/Logo';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressRing';
import { celebrate } from '@/components/ui/Celebration';
import { AvailabilityFields, BasicsFields, BodyFields, GoalPicker, LevelPicker, PreferenceFields } from '@/features/profile/ProfileFields';
import { type DraftErrors, type ProfileDraft, draftToProfile, emptyDraft, validateDraft } from '@/features/profile/profileForm';
import { recommendGoals } from '@/lib/fitness';
import { useAppStore } from '@/store/useAppStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { GOAL_LABELS } from '@/data/catalog';

const STEPS: { title: string; subtitle: string; fields: (keyof ProfileDraft)[] }[] = [
  { title: "Let's get to know you", subtitle: 'We use this to personalise your plan and greet you properly.', fields: ['name', 'age'] },
  { title: 'Your body today', subtitle: 'Used to estimate calorie needs and track progress. You can update it any time.', fields: ['heightCm', 'weightKg', 'targetWeightKg'] },
  { title: "What's your main goal?", subtitle: 'This shapes your workouts, calorie target and recommendations.', fields: [] },
  { title: 'Your experience level', subtitle: "We'll match exercise difficulty to where you are now.", fields: [] },
  { title: 'Preferences & equipment', subtitle: 'We only suggest exercises you can actually do.', fields: ['preferredStyles', 'equipment'] },
  { title: 'Weekly availability', subtitle: 'Pick your training days and how long you have per session.', fields: ['workoutDays'] },
  { title: 'Your personalised targets', subtitle: 'Calculated from your details. Fine-tune them later in Settings.', fields: [] },
];

export default function Onboarding() {
  useDocumentTitle('Get started');
  const navigate = useNavigate();
  const hasProfile = useAppStore((s) => !!s.profile);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [draft, setDraft] = useState<ProfileDraft>(emptyDraft);
  const [errors, setErrors] = useState<DraftErrors>({});
  const set = (patch: Partial<ProfileDraft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setErrors((e) => {
      const next = { ...e };
      (Object.keys(patch) as (keyof ProfileDraft)[]).forEach((k) => delete next[k]);
      return next;
    });
  };

  const goals = useMemo(() => (step === STEPS.length - 1 ? recommendGoals(draftToProfile(draft)) : null), [step, draft]);
  if (hasProfile) return <Navigate to="/dashboard" replace />;

  const next = () => {
    const errs = validateDraft(draft, STEPS[step].fields);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (step === STEPS.length - 1) {
      const profile = draftToProfile(draft);
      completeOnboarding(profile, recommendGoals(profile));
      navigate('/dashboard');
      celebrate({ title: `Welcome, ${profile.name}!`, subtitle: 'Your plan is ready. Let\'s crush day one.' });
      return;
    }
    setDir(1);
    setStep((s) => s + 1);
  };
  const back = () => { setDir(-1); setStep((s) => Math.max(0, s - 1)); };

  const fieldProps = { draft, set, errors };
  const content = [
    <BasicsFields {...fieldProps} />, <BodyFields {...fieldProps} />, <GoalPicker {...fieldProps} />, <LevelPicker {...fieldProps} />,
    <PreferenceFields {...fieldProps} />, <AvailabilityFields {...fieldProps} />,
    goals && (
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          { icon: Flame, label: 'Daily calorie target', value: `${goals.calorieIntake.toLocaleString()} kcal`, note: GOAL_LABELS[draft.goal] },
          { icon: Target, label: 'Protein', value: `${goals.proteinG} g`, note: `Carbs ${goals.carbsG} g · Fat ${goals.fatG} g` },
          { icon: Droplet, label: 'Water', value: `${(goals.waterMl / 1000).toFixed(2)} L`, note: '~35 ml per kg body weight' },
          { icon: Footprints, label: 'Steps', value: goals.steps.toLocaleString(), note: `${goals.workoutsPerWeek} workouts / week` },
        ].map((g) => (
          <div key={g.label} className="rounded-2xl border border-white/[0.08] bg-ink-800/60 p-4">
            <g.icon className="mb-3 h-5 w-5 text-accent-ink" />
            <p className="text-xs text-fg-muted">{g.label}</p>
            <p className="num text-2xl font-bold">{g.value}</p>
            <p className="mt-0.5 text-xs text-fg-subtle">{g.note}</p>
          </div>
        ))}
        <p className="text-xs text-fg-subtle sm:col-span-2">Estimates use the Mifflin–St Jeor equation. They are a starting point, not medical advice.</p>
      </div>
    ),
  ];

  return (
    <div className=" flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between px-6 py-6">
        <Link to="/"><Logo /></Link>
        <span className="num text-sm text-fg-subtle">{step + 1} / {STEPS.length}</span>
      </header>
      <div className="mx-auto w-full max-w-2xl px-6">
        <ProgressBar value={(step + 1) / STEPS.length} height={4} />
      </div>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-6 py-10">
        <form onSubmit={(e) => { e.preventDefault(); next(); }} className="flex flex-1 flex-col" noValidate>
          <AnimatePresence mode="wait" custom={dir}>
            <motion.div key={step} custom={dir} initial={{ opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -40 }} transition={{ duration: 0.28 }} className="flex-1">
              <h1 className="font-display text-4xl font-bold uppercase leading-none sm:text-5xl">{STEPS[step].title}</h1>
              <p className="mb-8 mt-2 text-fg-muted">{STEPS[step].subtitle}</p>
              {content[step]}
            </motion.div>
          </AnimatePresence>
          <div className="mt-10 flex items-center justify-between gap-3">
            {step > 0 ? <Button variant="ghost" onClick={back}><ArrowLeft className="h-4 w-4" /> Back</Button> : <span />}
            <Button type="submit" size="lg">
              {step === STEPS.length - 1 ? <>Start training <Check className="h-4 w-4" /></> : <>Continue <ArrowRight className="h-4 w-4" /></>}
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}
