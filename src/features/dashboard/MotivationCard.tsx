import { AnimatePresence, motion } from 'framer-motion';
import { Quote, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { QUOTES, supportingMessage } from '@/lib/motivation';
import { useToday } from '@/hooks/useToday';

interface Props { name: string; streak: number; workedOutToday: boolean; stepsPct: number }

/** Daily mindset card: one locally stored thought per day, refreshable on demand. */
export function MotivationCard({ name, streak, workedOutToday, stepsPct }: Props) {
  const today = useToday();
  const motivation = useAppStore((s) => s.motivation);
  const refresh = useAppStore((s) => s.refreshMotivation);
  const [spin, setSpin] = useState(0);

  useEffect(() => { refresh(today); }, [today, refresh]);

  const quote = motivation ? QUOTES[motivation.index] : null;
  const next = () => { refresh(today, true); setSpin((s) => s + 1); };

  return (
    <section aria-label="Daily motivation" className="relative isolate overflow-hidden rounded-[var(--radius-card)] bg-[#20251D] p-6 text-[#F5F7F1] shadow-[var(--shadow-card)] ring-1 ring-white/10 sm:p-7">
      <Quote className="pointer-events-none absolute -right-4 -top-6 -z-10 h-44 w-44 rotate-180 text-lime-400 opacity-[0.12]" strokeWidth={1.25} aria-hidden />
      <div className="absolute inset-y-0 left-0 w-1.5 bg-lime-400" aria-hidden />
      <div className="flex items-start justify-between gap-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-lime-400">Your daily mindset</p>
        <button onClick={next} className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full bg-lime-400 px-3.5 text-xs font-bold text-on-accent transition hover:bg-lime-500 active:scale-95" aria-label="Show a new thought">
          <motion.span animate={{ rotate: spin * 180 }} transition={{ duration: 0.4 }}><RefreshCw className="h-3.5 w-3.5" /></motion.span>
          New thought
        </button>
      </div>
      <div className="mt-4 min-h-[5.5rem]">
        <AnimatePresence mode="wait">
          {quote && (
            <motion.blockquote key={motivation!.index} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3 }}
              className="font-display text-[28px] font-bold uppercase leading-[1.02] sm:text-[34px]" aria-live="polite">
              “{quote}”
            </motion.blockquote>
          )}
        </AnimatePresence>
      </div>
      <p className="mt-4 max-w-md text-sm text-[#C9CEC2]">{supportingMessage({ name, streak, workedOutToday, stepsPct })}</p>
    </section>
  );
}
