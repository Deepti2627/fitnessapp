import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { motion } from 'framer-motion';
import { ACCENTS, type ThemeMode } from '@/lib/theme';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/cn';

const MODES: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

/** Mode (light / dark / system) and colour theme picker. Changes apply instantly and persist. */
export function ThemePanel() {
  const themeMode = useAppStore((s) => s.settings.themeMode);
  const accent = useAppStore((s) => s.settings.accent);
  const update = useAppStore((s) => s.updateSettings);

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow mb-2.5">Mode</p>
        <div role="radiogroup" aria-label="Colour mode" className="grid grid-cols-3 gap-1 rounded-2xl border border-border bg-ink-800 p-1">
          {MODES.map(({ value, label, icon: Icon }) => {
            const active = themeMode === value;
            return (
              <button key={value} type="button" role="radio" aria-checked={active} onClick={() => update({ themeMode: value })}
                className={cn('relative flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition', active ? 'text-fg' : 'text-fg-subtle hover:text-fg')}>
                {active && <motion.span layoutId="mode-pill" className="absolute inset-0 rounded-xl bg-ink-850 shadow-[var(--shadow-card)] ring-1 ring-border" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
                <Icon className="relative h-4 w-4" /><span className="relative">{label}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <p className="eyebrow mb-2.5">Colour theme · {ACCENTS.length} options</p>
        <div role="radiogroup" aria-label="Colour theme" className="grid gap-2 sm:grid-cols-2">
          {ACCENTS.map((a) => {
            const active = accent === a.id;
            return (
              <button key={a.id} type="button" role="radio" aria-checked={active} onClick={() => update({ accent: a.id })}
                className={cn('flex items-center gap-3 rounded-2xl border p-3 text-left transition active:scale-[0.99]',
                  active ? 'border-lime-400 bg-lime-400/10' : 'border-border bg-ink-800 hover:border-white/20')}>
                <span className="flex -space-x-2">
                  {a.swatch.map((c) => <span key={c} className="h-7 w-7 rounded-full ring-2 ring-ink-850" style={{ background: c }} />)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-base font-semibold uppercase tracking-wide">{a.name}</span>
                  <span className="block truncate text-xs text-fg-subtle">{a.description}</span>
                </span>
                {active && <span className="grid h-6 w-6 place-items-center rounded-full bg-lime-400 text-on-accent"><Check className="h-3.5 w-3.5" /></span>}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-fg-subtle">Your theme is saved automatically on this device.</p>
      </div>
    </div>
  );
}
