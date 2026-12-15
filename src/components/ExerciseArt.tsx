import { BicepsFlexed, Dumbbell, Footprints, HeartPulse, PersonStanding, Target, Weight, ShieldHalf, type LucideIcon } from 'lucide-react';
import type { MuscleGroup } from '@/types';
import { MUSCLE_LABELS } from '@/data/catalog';
import { cn } from '@/lib/cn';

/**
 * Locally rendered, poster-style artwork for exercises and workouts: a bold colour block per
 * muscle group, a diagonal training-mat texture and an oversized icon. No external images.
 * Colours are content (fixed per category), so they read the same in light and dark mode.
 */
export const GROUP_ART: Record<MuscleGroup, { bg: string; fg: string; icon: LucideIcon; flip?: boolean }> = {
  chest: { bg: '#F28A35', fg: '#20251D', icon: Dumbbell },
  back: { bg: '#3A8FD8', fg: '#FFFFFF', icon: Weight },
  shoulders: { bg: '#269B70', fg: '#FFFFFF', icon: ShieldHalf },
  biceps: { bg: '#B9F432', fg: '#20251D', icon: BicepsFlexed },
  triceps: { bg: '#B9F432', fg: '#20251D', icon: BicepsFlexed, flip: true },
  legs: { bg: '#20251D', fg: '#B9F432', icon: Footprints },
  abs: { bg: '#2F3B24', fg: '#B9F432', icon: Target },
  full_body: { bg: '#20251D', fg: '#F28A35', icon: PersonStanding },
  cardio: { bg: '#E2513B', fg: '#FFFFFF', icon: HeartPulse },
};

interface Props {
  group: MuscleGroup;
  className?: string;
  iconClass?: string;
  label?: string;
  /** 'tile' centres the icon; 'banner' crops an oversized icon and shows the category name. */
  variant?: 'tile' | 'banner';
  title?: string;
  /** Banner only: show the small muscle-group label in the corner. */
  showGroup?: boolean;
}

export function ExerciseArt({ group, className, iconClass = 'h-7 w-7', label, variant = 'tile', title, showGroup = true }: Props) {
  const { bg, fg, icon: Icon, flip } = GROUP_ART[group];
  return (
    <div className={cn('relative isolate overflow-hidden rounded-xl', variant === 'tile' && 'grid place-items-center', className)}
      style={{ background: bg, color: fg }} role="img" aria-label={label ?? `${MUSCLE_LABELS[group]} illustration`}>
      <svg className="absolute inset-0 -z-10 h-full w-full opacity-[0.12]" aria-hidden>
        <defs>
          <pattern id={`mat-${group}`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
            <line x1="0" y1="0" x2="0" y2="10" stroke="currentColor" strokeWidth="3" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#mat-${group})`} />
      </svg>
      {variant === 'tile' ? (
        <Icon className={cn(iconClass, flip && '-scale-x-100')} strokeWidth={2} />
      ) : (
        <>
          <Icon className={cn('absolute -bottom-6 -right-4 h-40 w-40 rotate-[-12deg] opacity-90 transition-transform duration-500 group-hover:rotate-[-4deg] group-hover:scale-110', flip && '-scale-x-100')} strokeWidth={1.6} />
          {showGroup && <span className="absolute left-4 top-3.5 font-display text-sm font-bold uppercase tracking-[0.18em] opacity-80">{MUSCLE_LABELS[group]}</span>}
          {title && <span className="absolute bottom-3.5 left-4 max-w-[60%] font-display text-2xl font-bold uppercase leading-none">{title}</span>}
        </>
      )}
    </div>
  );
}
