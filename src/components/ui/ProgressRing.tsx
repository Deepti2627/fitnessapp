import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

interface Props {
  value: number; // 0..1 (values > 1 render full)
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: ReactNode;
  label?: string;
}

export function ProgressRing({ value, size = 120, stroke = 10, color = 'var(--color-lime-400)', track = 'rgb(255 255 255 / 0.07)', children, label }: Props) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value || 0));
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={label ?? `${Math.round(pct * 100)}% complete`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - pct) }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      {children && <div className="absolute inset-0 grid place-items-center text-center">{children}</div>}
    </div>
  );
}

export interface RingSpec { value: number; color: string; label: string }

/** Concentric activity rings (outer → inner). */
export function ActivityRings({ rings, size = 180, stroke = 16, gap = 4 }: { rings: RingSpec[]; size?: number; stroke?: number; gap?: number }) {
  return (
    <div className="relative" style={{ width: size, height: size }} role="img"
      aria-label={rings.map((r) => `${r.label} ${Math.round(Math.min(1, r.value) * 100)}%`).join(', ')}>
      {rings.map((ring, i) => {
        const s = size - i * (stroke + gap) * 2;
        return (
          <div key={ring.label} className="absolute" style={{ top: (size - s) / 2, left: (size - s) / 2 }}>
            <ProgressRing value={ring.value} size={s} stroke={stroke} color={ring.color} track={`color-mix(in srgb, ${ring.color} 16%, transparent)`} />
          </div>
        );
      })}
    </div>
  );
}

export function ProgressBar({ value, color = 'var(--color-lime-400)', className = '', height = 8 }: { value: number; color?: string; className?: string; height?: number }) {
  const pct = Math.max(0, Math.min(1, value || 0));
  return (
    <div className={`w-full overflow-hidden rounded-full bg-white/[0.07] ${className}`} style={{ height }} role="progressbar" aria-valuenow={Math.round(pct * 100)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${pct * 100}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} />
    </div>
  );
}
