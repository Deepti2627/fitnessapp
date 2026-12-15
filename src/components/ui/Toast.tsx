import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import { create } from 'zustand';

type Tone = 'success' | 'info' | 'error';
interface ToastItem { id: number; message: string; tone: Tone }
interface ToastStore { items: ToastItem[]; push: (message: string, tone?: Tone) => void; dismiss: (id: number) => void }

let counter = 0;
export const useToasts = create<ToastStore>((set, get) => ({
  items: [],
  push: (message, tone = 'success') => {
    const id = ++counter;
    set({ items: [...get().items.slice(-2), { id, message, tone }] });
    setTimeout(() => get().dismiss(id), 3200);
  },
  dismiss: (id) => set({ items: get().items.filter((t) => t.id !== id) }),
}));

export const toast = (message: string, tone?: Tone) => useToasts.getState().push(message, tone);

const icons = { success: CheckCircle2, info: Info, error: TriangleAlert };
const colors = { success: 'text-accent-ink', info: 'text-series-blue', error: 'text-danger' };

export function Toaster() {
  const items = useToasts((s) => s.items);
  const dismiss = useToasts((s) => s.dismiss);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6" aria-live="polite">
      <AnimatePresence>
        {items.map((t) => {
          const Icon = icons[t.tone];
          return (
            <motion.button key={t.id} layout onClick={() => dismiss(t.id)}
              initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-white/10 bg-ink-750/95 px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur">
              <Icon className={`h-4 w-4 ${colors[t.tone]}`} />
              {t.message}
            </motion.button>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
