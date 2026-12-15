import { Save } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { PageHeader } from '@/components/ui/Feedback';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Tag } from '@/components/ui/Chip';
import { toast } from '@/components/ui/Toast';
import { AvailabilityFields, BasicsFields, BodyFields, GoalPicker, LevelPicker, PreferenceFields } from '@/features/profile/ProfileFields';
import { type DraftErrors, type ProfileDraft, draftFromProfile, draftToProfile, validateDraft } from '@/features/profile/profileForm';
import { useAppStore } from '@/store/useAppStore';
import { useStreak, useXp } from '@/hooks/useFitnessData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { GOAL_LABELS, LEVEL_LABELS } from '@/data/catalog';
import { bmi } from '@/lib/fitness';
import { recommendGoals } from '@/lib/fitness';
import { todayKey } from '@/lib/date';

const ALL_FIELDS: (keyof ProfileDraft)[] = ['name', 'age', 'heightCm', 'weightKg', 'targetWeightKg', 'equipment', 'workoutDays', 'preferredStyles'];

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <Card className="grid gap-5 p-6 lg:grid-cols-[240px_1fr]">
      <div>
        <h2 className="font-display font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-fg-subtle">{description}</p>
      </div>
      <div>{children}</div>
    </Card>
  );
}

export default function Profile() {
  useDocumentTitle('Profile');
  const { profile, sessions } = useAppStore(useShallow((s) => ({ profile: s.profile!, sessions: s.sessions })));
  const updateProfile = useAppStore((s) => s.updateProfile);
  const updateGoals = useAppStore((s) => s.updateGoals);
  const logWeight = useAppStore((s) => s.logWeight);
  const { level, title, xp } = useXp();
  const streak = useStreak();
  const [draft, setDraft] = useState<ProfileDraft>(() => draftFromProfile(profile));
  const [errors, setErrors] = useState<DraftErrors>({});
  const [recalc, setRecalc] = useState(true);
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(draftFromProfile(profile)), [draft, profile]);
  const set = (patch: Partial<ProfileDraft>) => { setDraft((d) => ({ ...d, ...patch })); setErrors({}); };

  const save = () => {
    const errs = validateDraft(draft, ALL_FIELDS);
    setErrors(errs);
    if (Object.keys(errs).length) { toast('Please fix the highlighted fields', 'error'); return; }
    const next = draftToProfile(draft, profile.createdAt);
    if (next.weightKg !== profile.weightKg) logWeight(todayKey(), next.weightKg);
    updateProfile(next);
    if (recalc) updateGoals(recommendGoals(next));
    setDraft(draftFromProfile(next));
    toast(recalc ? 'Profile saved and daily targets updated' : 'Profile saved');
  };

  const props = { draft, set, errors };
  return (
    <div className="space-y-5 pb-24">
      <PageHeader eyebrow="Account" title="Your profile" />
      <Card className="flex flex-col items-center gap-5 p-6 sm:flex-row">
        <div className="grid h-20 w-20 place-items-center rounded-3xl bg-lime-400 font-display text-3xl font-bold text-on-accent">{profile.name.charAt(0).toUpperCase()}</div>
        <div className="flex-1 text-center sm:text-left">
          <p className="font-display text-2xl font-bold">{profile.name}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-1.5 sm:justify-start">
            <Tag tone="lime">Level {level} · {title}</Tag><Tag>{GOAL_LABELS[profile.goal]}</Tag><Tag>{LEVEL_LABELS[profile.level]}</Tag>
          </div>
          <p className="mt-2 text-xs text-fg-subtle">Member since {new Date(profile.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</p>
        </div>
        <div className="grid grid-cols-4 gap-4 text-center">
          {[['Workouts', sessions.length], ['XP', xp.toLocaleString()], ['Streak', streak], ['BMI', bmi(profile.weightKg, profile.heightCm)]].map(([l, v]) => (
            <div key={String(l)}><p className="num text-xl font-bold">{v}</p><p className="text-[11px] text-fg-subtle">{l}</p></div>
          ))}
        </div>
      </Card>

      <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-5" noValidate>
        <Section title="About you" description="Your name, age and gender (optional)."><BasicsFields {...props} /></Section>
        <Section title="Body" description="Used for calorie, BMI and water calculations."><BodyFields {...props} /></Section>
        <Section title="Fitness goal" description="Drives workout recommendations and calorie targets."><GoalPicker {...props} /></Section>
        <Section title="Experience" description="Controls the difficulty of suggested exercises."><LevelPicker {...props} /></Section>
        <Section title="Preferences & equipment" description="We only recommend what you can do."><PreferenceFields {...props} /></Section>
        <Section title="Availability" description="Your training days and session length."><AvailabilityFields {...props} /></Section>

        <div className="fixed inset-x-0 bottom-[68px] z-30 border-t border-white/[0.06] bg-ink-900/90 px-4 py-3 backdrop-blur-xl lg:bottom-0 lg:left-64">
          <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 lg:px-6">
            <label className="flex items-center gap-2 text-sm text-fg-muted">
              <input type="checkbox" checked={recalc} onChange={(e) => setRecalc(e.target.checked)} className="h-4 w-4 accent-lime-400" />
              Recalculate my daily targets
            </label>
            <div className="flex gap-2">
              <Button variant="ghost" disabled={!dirty} onClick={() => { setDraft(draftFromProfile(profile)); setErrors({}); }}>Discard</Button>
              <Button type="submit" icon={<Save className="h-4 w-4" />} disabled={!dirty}>Save changes</Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
