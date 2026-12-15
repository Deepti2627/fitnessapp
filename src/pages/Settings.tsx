import { Database, Download, RotateCcw, Sparkles, Target, Trash2, Upload, Volume2, WifiOff } from 'lucide-react';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useShallow } from 'zustand/react/shallow';
import { PageHeader } from '@/components/ui/Feedback';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, SwitchButton } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { toast } from '@/components/ui/Toast';
import { exportData, useAppStore } from '@/store/useAppStore';
import { recommendGoals } from '@/lib/fitness';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import type { DailyGoals } from '@/types';
import { ThemePanel } from '@/features/settings/ThemePanel';
import { Palette, Smartphone } from 'lucide-react';
import { StepCounterPanel } from '@/features/steps/StepCounter';
import { InstallPanel } from '@/features/install/InstallApp';

const GOAL_FIELDS: { key: keyof DailyGoals; label: string; suffix: string; min: number; max: number }[] = [
  { key: 'steps', label: 'Daily steps', suffix: 'steps', min: 1000, max: 50000 },
  { key: 'caloriesBurned', label: 'Calories burned (Move)', suffix: 'kcal', min: 100, max: 3000 },
  { key: 'activeMinutes', label: 'Active minutes', suffix: 'min', min: 5, max: 300 },
  { key: 'waterMl', label: 'Water', suffix: 'ml', min: 500, max: 8000 },
  { key: 'calorieIntake', label: 'Calorie intake', suffix: 'kcal', min: 1000, max: 6000 },
  { key: 'proteinG', label: 'Protein', suffix: 'g', min: 20, max: 400 },
  { key: 'carbsG', label: 'Carbohydrates', suffix: 'g', min: 20, max: 800 },
  { key: 'fatG', label: 'Fat', suffix: 'g', min: 10, max: 300 },
  { key: 'workoutsPerWeek', label: 'Workouts per week', suffix: '/wk', min: 1, max: 14 },
];

function Toggle({ checked, onChange, label, description, icon }: { checked: boolean; onChange: (v: boolean) => void; label: string; description: string; icon: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
      <span className="flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.05] text-fg-muted">{icon}</span>
        <span><span className="block text-sm font-medium">{label}</span><span className="block text-xs text-fg-subtle">{description}</span></span>
      </span>
      <SwitchButton checked={checked} onChange={onChange} label={label} />
    </label>
  );
}

export default function Settings() {
  useDocumentTitle('Settings');
  const navigate = useNavigate();
  const { goals, settings, profile } = useAppStore(useShallow((s) => ({ goals: s.goals, settings: s.settings, profile: s.profile })));
  const updateGoals = useAppStore((s) => s.updateGoals);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const loadDemo = useAppStore((s) => s.loadDemo);
  const resetAll = useAppStore((s) => s.resetAll);
  const importData = useAppStore((s) => s.importData);
  const [form, setForm] = useState<Record<string, string>>(() => Object.fromEntries(GOAL_FIELDS.map((f) => [f.key, String(goals[f.key])])));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<'reset' | 'demo' | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const saveGoals = () => {
    const errs: Record<string, string> = {};
    const patch: Partial<DailyGoals> = {};
    for (const f of GOAL_FIELDS) {
      const n = Number(form[f.key]);
      if (!form[f.key].trim() || !Number.isFinite(n) || n < f.min || n > f.max) errs[f.key] = `${f.min.toLocaleString()}–${f.max.toLocaleString()}`;
      else patch[f.key] = Math.round(n);
    }
    setErrors(errs);
    if (Object.keys(errs).length) return toast('Some goals are out of range', 'error');
    updateGoals(patch);
    toast('Daily goals updated');
  };
  const useRecommended = () => {
    if (!profile) return;
    const rec = recommendGoals(profile);
    setForm(Object.fromEntries(GOAL_FIELDS.map((f) => [f.key, String(rec[f.key])])));
    setErrors({});
  };

  const doExport = () => {
    const blob = new Blob([JSON.stringify({ app: 'FitTrack', version: 1, exportedAt: new Date().toISOString(), data: exportData() }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fittrack-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Backup downloaded');
  };
  const doImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error('File is too large.');
      const json = JSON.parse(await file.text());
      importData(json?.data ?? json);
      toast('Backup restored');
      navigate('/dashboard');
    } catch (e) {
      toast(e instanceof SyntaxError ? 'That file is not valid JSON.' : (e as Error).message, 'error');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Account" title="Settings" />

      <Card>
        <CardHeader icon={<Target className="h-4 w-4" />} title="Daily goals" subtitle="These targets power your rings, challenges and progress bars."
          action={<Button size="sm" variant="ghost" icon={<Sparkles className="h-3.5 w-3.5" />} onClick={useRecommended}>Use recommended</Button>} />
        <form onSubmit={(e) => { e.preventDefault(); saveGoals(); }} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" noValidate>
          {GOAL_FIELDS.map((f) => (
            <Input key={f.key} label={f.label} type="number" suffix={f.suffix} value={form[f.key]} error={errors[f.key]}
              onChange={(e) => { setForm((s) => ({ ...s, [f.key]: e.target.value })); setErrors((er) => ({ ...er, [f.key]: '' })); }} />
          ))}
          <div className="flex justify-end sm:col-span-2 lg:col-span-3"><Button type="submit">Save goals</Button></div>
        </form>
      </Card>

      <Card>
        <CardHeader icon={<Palette className="h-4 w-4" />} title="Appearance" subtitle="Light, dark or system mode, plus six colour themes." />
        <ThemePanel />
      </Card>

      <Card>
        <CardHeader icon={<Smartphone className="h-4 w-4" />} title="Phone app & steps" subtitle="Install FitTrack on your phone and count steps with its motion sensor." />
        <div className="grid gap-3 lg:grid-cols-2">
          <StepCounterPanel />
          <InstallPanel />
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Preferences" />
          <div className="divide-y divide-white/[0.05]">
            <Toggle checked={settings.sound} onChange={(sound) => updateSettings({ sound })} label="Timer sounds" description="Beep when rest and timed sets finish." icon={<Volume2 className="h-4 w-4" />} />
            <Toggle checked={settings.reducedMotion} onChange={(reducedMotion) => updateSettings({ reducedMotion })} label="Reduce motion" description="Minimise animations across the app." icon={<Sparkles className="h-4 w-4" />} />
          </div>
        </Card>
        <Card>
          <CardHeader icon={<Database className="h-4 w-4" />} title="Your data" subtitle="Stored only in this browser's local storage." />
          <div className="grid gap-2 sm:grid-cols-2">
            <Button variant="secondary" icon={<Download className="h-4 w-4" />} onClick={doExport}>Export backup</Button>
            <Button variant="secondary" icon={<Upload className="h-4 w-4" />} onClick={() => fileRef.current?.click()}>Import backup</Button>
            <Button variant="secondary" icon={<RotateCcw className="h-4 w-4" />} onClick={() => setConfirm('demo')}>Reset demo data</Button>
            <Button variant="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setConfirm('reset')}>Delete all data</Button>
          </div>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => doImport(e.target.files?.[0])} />
        </Card>
      </div>

      <Card className="flex items-start gap-4">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-lime-400/10 text-accent-ink"><WifiOff className="h-5 w-5" /></div>
        <div className="text-sm text-fg-muted">
          <p className="font-display font-semibold text-fg">About FitTrack</p>
          <p className="mt-1">FitTrack runs entirely in your browser. It uses no paid APIs, API keys, accounts or external AI services. The workout generator and coach are rule-based algorithms, and exercise and food data ship with the app. Nutritional values and calorie estimates are approximate. FitTrack is not a substitute for advice from a doctor, dietitian or qualified trainer.</p>
        </div>
      </Card>

      <Modal open={confirm !== null} onClose={() => setConfirm(null)} size="sm"
        title={confirm === 'reset' ? 'Delete all data?' : 'Reset to demo data?'}
        description={confirm === 'reset' ? 'This permanently removes your profile, workouts, nutrition logs and progress from this browser.' : 'Your current data will be replaced with a fresh demo profile and 90 days of sample history.'}
        footer={<>
          <Button variant="ghost" onClick={() => setConfirm(null)}>Cancel</Button>
          {confirm === 'reset'
            ? <Button variant="danger" onClick={() => { resetAll(); setConfirm(null); navigate('/'); toast('All data deleted', 'info'); }}>Delete everything</Button>
            : <Button onClick={() => { loadDemo(); setConfirm(null); navigate('/dashboard'); toast('Demo data restored'); }}>Reset demo data</Button>}
        </>}>
        <p className="text-sm text-fg-muted">Tip: export a backup first if you might want this data later.</p>
      </Modal>
    </div>
  );
}
