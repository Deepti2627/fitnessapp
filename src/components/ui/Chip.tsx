import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

export function Chip({ active, onClick, children, icon, className }: { active?: boolean; onClick?: () => void; children: ReactNode; icon?: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[13px] font-medium transition active:scale-95',
        active ? 'border-lime-400 bg-lime-400 font-semibold text-on-accent' : 'border-border bg-ink-850 text-fg-muted hover:border-fg/25 hover:text-fg',
        className,
      )}
    >
      {active ? <Check className="h-3.5 w-3.5" /> : icon}
      {children}
    </button>
  );
}

const tones = {
  lime: 'bg-lime-400/20 text-accent-ink border-lime-400/40',
  neutral: 'bg-ink-800 text-fg-muted border-border',
  blue: 'bg-series-blue/15 text-blue-ink border-series-blue/25',
  orange: 'bg-series-orange/15 text-orange-ink border-series-orange/25',
  warn: 'bg-warn/15 text-warn border-warn/25',
  danger: 'bg-danger/15 text-danger border-danger/25',
};

export function Tag({ children, tone = 'neutral', className }: { children: ReactNode; tone?: keyof typeof tones; className?: string }) {
  return <span className={cn('inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold', tones[tone], className)}>{children}</span>;
}

export function Segmented<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; className?: string }) {
  return (
    <div role="tablist" className={cn('inline-flex max-w-full overflow-x-auto rounded-xl border border-border bg-ink-800 p-1', className)}>
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} type="button" onClick={() => onChange(o.value)}
          className={cn('h-8 shrink-0 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition', value === o.value ? 'bg-ink-850 text-fg shadow-[var(--shadow-card)] ring-1 ring-border' : 'text-fg-subtle hover:text-fg')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
