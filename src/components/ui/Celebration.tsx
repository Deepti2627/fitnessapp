import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { useMemo } from 'react';
import { create } from 'zustand';
import { Button } from './Button';

interface Celebrate { title: string; subtitle?: string; xp?: number }
interface Store { current: Celebrate | null; show: (c: Celebrate) => void; hide: () => void }

export const useCelebration = create<Store>((set) => ({ current: null, show: (current) => set({ current }), hide: () => set({ current: null }) }));
export const celebrate = (c: Celebrate) => useCelebration.getState().show(c);

const COLORS = ['#B9F432', '#3A8FD8', '#F28A35', '#269B70', '#20251D'];

function Confetti() {
  const pieces = useMemo(() => Array.from({ length: 70 }, (_, i) => ({
    id: i, x: (Math.random() - 0.5) * 700, y: -(Math.random() * 420 + 160), r: Math.random() * 540 - 270,
    color: COLORS[i % COLORS.length], w: Math.random() * 6 + 5, delay: Math.random() * 0.15,
  })), []);
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2">
      {pieces.map((p) => (
        <motion.span key={p.id} className="absolute block rounded-[2px]" style={{ width: p.w, height: p.w * 0.45, background: p.color }}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
          animate={{ x: p.x, y: [0, p.y, p.y + 520], rotate: p.r, opacity: [1, 1, 0] }}
          transition={{ duration: 2.1, delay: p.delay, ease: 'easeOut', times: [0, 0.35, 1] }} />
      ))}
    </div>
  );
}

export function CelebrationLayer() {
  const { current, hide } = useCelebration();
  return (
    <AnimatePresence>
      {current && (
        <motion.div className="fixed inset-0 z-[70] grid place-items-center bg-scrim p-6 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={hide}>
          <Confetti />
          <motion.div role="alertdialog" aria-label={current.title} onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm rounded-3xl border border-lime-400/25 bg-ink-850 p-8 text-center ring-1 ring-lime-400/60"
            initial={{ scale: 0.8, y: 30 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0 }} transition={{ type: 'spring', damping: 16, stiffness: 260 }}>
            <motion.div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-lime-400 text-on-accent"
              initial={{ rotate: -20, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ delay: 0.15, type: 'spring' }}>
              <Sparkles className="h-8 w-8" />
            </motion.div>
            <h2 className="font-display text-2xl font-bold">{current.title}</h2>
            {current.subtitle && <p className="mt-2 text-sm text-fg-muted">{current.subtitle}</p>}
            {current.xp ? <p className="num mt-4 text-3xl font-bold text-accent-ink">+{current.xp} XP</p> : null}
            <Button className="mt-6 w-full" onClick={hide}>Awesome</Button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
