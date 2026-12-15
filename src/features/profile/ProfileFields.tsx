import { Activity, Bike, Dumbbell, Flame, HeartPulse, Mountain, Scale, Sprout, StretchHorizontal, Trophy, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import { Chip } from '@/components/ui/Chip';
import { Input, Select } from '@/components/ui/Field';
import { EQUIPMENT_LABELS, EQUIPMENT_LIST, GOAL_LABELS, LEVEL_LABELS, STYLE_LABELS, STYLES, WEEKDAYS_SHORT } from '@/data/catalog';
import { cn } from '@/lib/cn';
import type { Gender, Goal, Level } from '@/types';
import { type DraftErrors, type ProfileDraft, toggle } from './profileForm';

interface Props { draft: ProfileDraft; set: (patch: Partial<ProfileDraft>) => void; errors: DraftErrors }

export function BasicsFields({ draft, set, errors }: Props) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Input label="Name" value={draft.name} onChange={(e) => set({ name: e.target.value })} error={errors.name} placeholder="Your first name" autoComplete="given-name" maxLength={40} className="sm:col-span-2" />
      <Input label="Age" type="number" inputMode="numeric" value={draft.age} onChange={(e) => set({ age: e.target.value })} error={errors.age} placeholder="28" suffix="yrs" />
      <Select label="Gender (optional)" value={draft.gender} onChange={(e) => set({ gender: e.target.value as Gender })}
        options={[{ value: 'unspecified', label: 'Prefer not to say' }, { value: 'female', label: 'Female' }, { value: 'male', label: 'Male' }, { value: 'other', label: 'Other' }]} />
    </div>
  );
}

export function BodyFields({ draft, set, errors }: Props) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Input label="Height" type="number" inputMode="decimal" value={draft.heightCm} onChange={(e) => set({ heightCm: e.target.value })} error={errors.heightCm} placeholder="170" suffix="cm" />
      <Input label="Current weight" type="number" inputMode="decimal" step="0.1" value={draft.weightKg} onChange={(e) => set({ weightKg: e.target.value })} error={errors.weightKg} placeholder="70" suffix="kg" />
      <Input label="Target weight (optional)" type="number" inputMode="decimal" step="0.1" value={draft.targetWeightKg} onChange={(e) => set({ targetWeightKg: e.target.value })} error={errors.targetWeightKg} placeholder="65" suffix="kg" />
    </div>
  );
}

const GOAL_META: Record<Goal, { icon: ReactNode; desc: string }> = {
  weight_loss: { icon: <Flame className="h-5 w-5" />, desc: 'Burn fat while keeping muscle' },
  muscle_building: { icon: <Dumbbell className="h-5 w-5" />, desc: 'Add size and definition' },
  strength: { icon: <Trophy className="h-5 w-5" />, desc: 'Lift heavier, get stronger' },
  general_fitness: { icon: <HeartPulse className="h-5 w-5" />, desc: 'Feel better, move better' },
  endurance: { icon: <Mountain className="h-5 w-5" />, desc: 'Go longer with more stamina' },
};

const LEVEL_META: Record<Level, { icon: ReactNode; desc: string }> = {
  beginner: { icon: <Sprout className="h-5 w-5" />, desc: 'New or returning after a long break' },
  intermediate: { icon: <Activity className="h-5 w-5" />, desc: 'Training consistently for 6+ months' },
  advanced: { icon: <Zap className="h-5 w-5" />, desc: 'Years of structured training' },
};

function OptionCard({ active, onClick, icon, title, desc }: { active: boolean; onClick: () => void; icon: ReactNode; title: string; desc: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={cn('flex items-center gap-3.5 rounded-2xl border p-4 text-left transition active:scale-[0.99]',
        active ? 'border-lime-400/60 bg-lime-400/[0.08] ring-1 ring-lime-400/60' : 'border-white/[0.08] bg-ink-800/60 hover:border-white/20')}>
      <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl', active ? 'bg-lime-400 text-on-accent' : 'bg-white/[0.05] text-fg-muted')}>{icon}</span>
      <span>
        <span className="block font-display font-semibold">{title}</span>
        <span className="block text-xs text-fg-muted">{desc}</span>
      </span>
    </button>
  );
}

export function GoalPicker({ draft, set }: Props) {
  return (
    <div className="grid gap-2.5 sm:grid-cols-2">
      {(Object.keys(GOAL_LABELS) as Goal[]).map((g) => (
        <OptionCard key={g} active={draft.goal === g} onClick={() => set({ goal: g })} icon={GOAL_META[g].icon} title={GOAL_LABELS[g]} desc={GOAL_META[g].desc} />
      ))}
    </div>
  );
}

export function LevelPicker({ draft, set }: Props) {
  return (
    <div className="grid gap-2.5">
      {(Object.keys(LEVEL_LABELS) as Level[]).map((l) => (
        <OptionCard key={l} active={draft.level === l} onClick={() => set({ level: l })} icon={LEVEL_META[l].icon} title={LEVEL_LABELS[l]} desc={LEVEL_META[l].desc} />
      ))}
    </div>
  );
}

const STYLE_ICONS = { strength: Dumbbell, hiit: Zap, cardio: Bike, mobility: StretchHorizontal, circuit: Scale };

export function PreferenceFields({ draft, set, errors }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2.5 text-xs font-medium text-fg-muted">Workout styles you enjoy</p>
        <div className="flex flex-wrap gap-2">
          {STYLES.map((s) => {
            const Icon = STYLE_ICONS[s];
            return <Chip key={s} active={draft.preferredStyles.includes(s)} onClick={() => set({ preferredStyles: toggle(draft.preferredStyles, s) })} icon={<Icon className="h-3.5 w-3.5" />}>{STYLE_LABELS[s]}</Chip>;
          })}
        </div>
        {errors.preferredStyles && <p className="mt-2 text-xs text-danger">{errors.preferredStyles}</p>}
      </div>
      <div>
        <p className="mb-2.5 text-xs font-medium text-fg-muted">Equipment you have access to</p>
        <div className="flex flex-wrap gap-2">
          {EQUIPMENT_LIST.map((e) => (
            <Chip key={e} active={draft.equipment.includes(e)} onClick={() => set({ equipment: e === 'bodyweight' ? draft.equipment : toggle(draft.equipment, e) })}>
              {EQUIPMENT_LABELS[e]}
            </Chip>
          ))}
        </div>
        <p className="mt-2 text-xs text-fg-subtle">Bodyweight exercises are always included.</p>
        {errors.equipment && <p className="mt-2 text-xs text-danger">{errors.equipment}</p>}
      </div>
    </div>
  );
}

export function DaysPicker({ value, onChange, error }: { value: number[]; onChange: (days: number[]) => void; error?: string }) {
  const order = [1, 2, 3, 4, 5, 6, 0];
  return (
    <div>
      <div className="grid grid-cols-7 gap-1.5">
        {order.map((d) => {
          const active = value.includes(d);
          return (
            <button key={d} type="button" aria-pressed={active} onClick={() => onChange(toggle(value, d))}
              className={cn('h-12 rounded-xl border text-xs font-semibold transition active:scale-95', active ? 'border-lime-400/60 bg-lime-400 text-on-accent' : 'border-white/10 bg-ink-800 text-fg-muted hover:border-white/25')}>
              {WEEKDAYS_SHORT[d]}
            </button>
          );
        })}
      </div>
      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
    </div>
  );
}

export const SESSION_OPTIONS = [15, 20, 30, 45, 60, 75];

export function AvailabilityFields({ draft, set, errors }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2.5 text-xs font-medium text-fg-muted">Which days can you train?</p>
        <DaysPicker value={draft.workoutDays} onChange={(workoutDays) => set({ workoutDays })} error={errors.workoutDays} />
        <p className="mt-2 text-xs text-fg-subtle">{draft.workoutDays.length} day{draft.workoutDays.length === 1 ? '' : 's'} per week</p>
      </div>
      <div>
        <p className="mb-2.5 text-xs font-medium text-fg-muted">How long per session?</p>
        <div className="flex flex-wrap gap-2">
          {SESSION_OPTIONS.map((m) => <Chip key={m} active={draft.sessionMinutes === m} onClick={() => set({ sessionMinutes: m })}>{m} min</Chip>)}
        </div>
      </div>
    </div>
  );
}
