import { motion } from 'framer-motion';
import type { MuscleGroup } from '@/types';
import { GROUP_ART } from '@/components/ExerciseArt';
import { cn } from '@/lib/cn';

export type Category = MuscleGroup | 'arms';

export const CATEGORIES: { id: Category; label: string; art: MuscleGroup }[] = [
  { id: 'chest', label: 'Chest', art: 'chest' },
  { id: 'back', label: 'Back', art: 'back' },
  { id: 'shoulders', label: 'Shoulders', art: 'shoulders' },
  { id: 'arms', label: 'Arms', art: 'biceps' },
  { id: 'legs', label: 'Legs', art: 'legs' },
  { id: 'abs', label: 'Abs', art: 'abs' },
  { id: 'full_body', label: 'Full Body', art: 'full_body' },
  { id: 'cardio', label: 'Cardio', art: 'cardio' },
];

/** True when a muscle group belongs to a category ("arms" covers biceps and triceps). */
export const inCategory = (group: MuscleGroup, cat: Category) => (cat === 'arms' ? group === 'biceps' || group === 'triceps' : group === cat);

export function CategoryGrid({ active, onSelect, counts }: { active: Category | 'all'; onSelect: (c: Category | 'all') => void; counts?: Partial<Record<Category, number>> }) {
  return (
    <div className="scroll-x -mx-4 px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-3 sm:overflow-visible sm:px-0 lg:grid-cols-8">
      {CATEGORIES.map((c, i) => {
        const { bg, fg, icon: Icon } = GROUP_ART[c.art];
        const isActive = active === c.id;
        return (
          <motion.button key={c.id} type="button" onClick={() => onSelect(isActive ? 'all' : c.id)} aria-pressed={isActive}
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} whileTap={{ scale: 0.96 }}
            className={cn('group relative isolate h-24 w-28 shrink-0 overflow-hidden rounded-2xl p-3 text-left transition sm:w-auto',
              isActive ? 'ring-[3px] ring-fg ring-offset-2 ring-offset-ink-950' : 'hover:-translate-y-0.5')}
            style={{ background: bg, color: fg }}>
            <Icon className="absolute -bottom-3 -right-3 h-16 w-16 rotate-[-12deg] opacity-90 transition-transform duration-300 group-hover:scale-110" strokeWidth={1.75} />
            <span className="relative block font-display text-lg font-bold uppercase leading-none">{c.label}</span>
            {counts?.[c.id] !== undefined && <span className="relative mt-1 block text-[11px] font-semibold opacity-75">{counts[c.id]} {counts[c.id] === 1 ? 'item' : 'items'}</span>}
          </motion.button>
        );
      })}
    </div>
  );
}
