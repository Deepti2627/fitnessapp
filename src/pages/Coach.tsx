import { Bot, Info, SendHorizontal, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Fragment, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useShallow } from 'zustand/react/shallow';
import { PageHeader } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { useAppStore } from '@/store/useAppStore';
import { coachRespond } from '@/lib/coachEngine';
import { FALLBACK_SUGGESTIONS } from '@/data/coachKnowledge';
import { uid } from '@/lib/id';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/cn';
import type { CoachMessage } from '@/types';

/** Renders **bold** and line breaks without injecting HTML. */
function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split('\n').map((line, i, arr) => (
        <Fragment key={i}>
          {line.split(/(\*\*[^*]+\*\*)/g).map((part, j) => (part.startsWith('**') && part.endsWith('**') ? <strong key={j} className="font-semibold text-fg">{part.slice(2, -2)}</strong> : part))}
          {i < arr.length - 1 && <br />}
        </Fragment>
      ))}
    </>
  );
}

export default function Coach() {
  useDocumentTitle('Coach');
  const { profile, sessions, plan, messages } = useAppStore(useShallow((s) => ({ profile: s.profile!, sessions: s.sessions, plan: s.plan, messages: s.coachMessages })));
  const addMessages = useAppStore((s) => s.addCoachMessages);
  const clearCoach = useAppStore((s) => s.clearCoach);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<number | undefined>(undefined);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages.length, typing]);
  useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || typing) return;
    if (trimmed.length > 300) return;
    const userMsg: CoachMessage = { id: uid('m-'), role: 'user', text: trimmed, createdAt: new Date().toISOString() };
    addMessages([userMsg]);
    setInput('');
    setTyping(true);
    const reply = coachRespond(trimmed, { profile, sessions, plan });
    timeoutRef.current = window.setTimeout(() => {
      addMessages([{ id: uid('m-'), role: 'coach', text: reply.text, links: reply.links, suggestions: reply.suggestions, createdAt: new Date().toISOString() }]);
      setTyping(false);
    }, 450 + Math.min(700, reply.text.length * 2));
  };

  const lastCoach = [...messages].reverse().find((m) => m.role === 'coach');
  const suggestions = lastCoach?.suggestions?.length ? lastCoach.suggestions : FALLBACK_SUGGESTIONS;

  return (
    <div className="flex h-[calc(100dvh-11rem)] min-h-[520px] flex-col lg:h-[calc(100dvh-6rem)]">
      <PageHeader eyebrow="Assist" title="FitTrack Coach" actions={messages.length > 0 && <Button variant="ghost" size="sm" icon={<Trash2 className="h-4 w-4" />} onClick={clearCoach}>Clear chat</Button>} />
      <div className="mb-3 flex items-start gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.02] px-4 py-3 text-xs text-fg-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-series-blue" />
        <p><span className="font-semibold text-fg">Rule-based assistant, not an AI model or a medical professional.</span> Answers come from a built-in knowledge base using keyword matching and your FitTrack data, all on your device. For pain, injury or medical conditions, consult a qualified professional.</p>
      </div>

      <div className="card flex min-h-0 flex-1 flex-col overflow-hidden p-0">
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6" role="log" aria-live="polite">
          {messages.length === 0 && (
            <div className="flex gap-3">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-lime-400 text-on-accent"><Bot className="h-5 w-5" /></div>
              <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-ink-750 px-4 py-3 text-sm text-fg-muted">
                Hi {profile.name}! I'm your FitTrack Coach. Ask me to suggest a workout, explain an exercise's technique, tell you whether to rest today, answer nutrition basics, or give you a bit of motivation.
              </div>
            </div>
          )}
          <AnimatePresence initial={false}>
            {messages.map((m) => (
              <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn('flex gap-3', m.role === 'user' && 'flex-row-reverse')}>
                {m.role === 'coach' && <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-lime-400 text-on-accent"><Bot className="h-5 w-5" /></div>}
                <div className={cn('max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed', m.role === 'user' ? 'rounded-tr-sm bg-lime-400 font-medium text-on-accent' : 'rounded-tl-sm bg-ink-750 text-fg-muted')}>
                  <RichText text={m.text} />
                  {m.links && m.links.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {m.links.map((l) => <Link key={l.to + l.label} to={l.to} className="rounded-lg bg-white/[0.06] px-2.5 py-1 text-xs font-semibold text-accent-ink hover:bg-white/10">{l.label} →</Link>)}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {typing && (
            <div className="flex gap-3" aria-label="Coach is typing">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-lime-400 text-on-accent"><Bot className="h-5 w-5" /></div>
              <div className="flex items-center gap-1 rounded-2xl rounded-tl-sm bg-ink-750 px-4 py-3">
                {[0, 1, 2].map((i) => <motion.span key={i} className="h-2 w-2 rounded-full bg-fg-subtle" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: i * 0.15 }} />)}
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
        <div className="border-t border-white/[0.06] p-3 sm:p-4">
          <div className="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1">
            {suggestions.map((s) => (
              <button key={s} onClick={() => send(s)} disabled={typing} className="shrink-0 rounded-full border border-white/10 px-3 py-1.5 text-xs font-medium text-fg-muted transition hover:border-lime-400/40 hover:text-fg disabled:opacity-40">{s}</button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2">
            <label className="sr-only" htmlFor="coach-input">Message the coach</label>
            <input id="coach-input" value={input} onChange={(e) => setInput(e.target.value)} maxLength={300} placeholder="Ask about workouts, technique, rest days, nutrition…" className="field h-11" autoComplete="off" />
            <Button type="submit" size="icon" className="h-11 w-11" disabled={!input.trim() || typing} aria-label="Send"><SendHorizontal className="h-4 w-4" /></Button>
          </form>
        </div>
      </div>
    </div>
  );
}
