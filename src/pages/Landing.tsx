import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Bot, Check, Dumbbell, Flame, LayoutDashboard, LineChart, Lock, Palette, Quote, Sparkles, Trophy, UtensilsCrossed, WifiOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/layout/Logo';
import { Button } from '@/components/ui/Button';
import { ActivityRings } from '@/components/ui/ProgressRing';
import { Modal } from '@/components/ui/Modal';
import { ExerciseArt } from '@/components/ExerciseArt';
import { ThemePanel } from '@/features/settings/ThemePanel';
import { InstallButton } from '@/features/install/InstallApp';
import { CATEGORIES } from '@/features/workouts/CategoryGrid';
import { EXERCISES, FOODS } from '@/data/catalog';
import { LIBRARY_WORKOUTS } from '@/data/workouts';
import { QUOTES } from '@/lib/motivation';
import { useAppStore } from '@/store/useAppStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { toast } from '@/components/ui/Toast';

const FEATURES = [
  { icon: Dumbbell, title: 'Guided workouts', text: 'A timed player with rest timers, set logging and keyboard controls for every session.' },
  { icon: Sparkles, title: 'Plan generator', text: 'Rule-based engine builds a weekly plan from your goal, level, equipment and schedule.' },
  { icon: UtensilsCrossed, title: 'Nutrition & water', text: 'Food diary with Indian staples, macro tracking and a one-tap water log.' },
  { icon: LineChart, title: 'Progress analytics', text: 'Weight, BMI, measurements, personal records and trends over any date range.' },
  { icon: Trophy, title: 'Challenges & XP', text: 'Daily and weekly challenges, levels, streaks and badges to keep you coming back.' },
  { icon: Bot, title: 'Offline coach', text: 'Keyword-based assistant for technique, rest days and motivation. No AI service.' },
];

const STEPS = [
  { title: 'Tell us your goal', text: 'Pick a goal, your level, the equipment you own and how many days you can train.' },
  { title: 'Get your plan', text: 'FitTrack builds a balanced week of workouts and daily targets for food, water and steps.' },
  { title: 'Train and track', text: 'Follow the guided player, log meals, and watch your streak, XP and records grow.' },
];

const STATS = [
  { value: EXERCISES.length, label: 'Exercises' },
  { value: LIBRARY_WORKOUTS.length, label: 'Ready workouts' },
  { value: FOODS.length, label: 'Foods' },
  { value: QUOTES.length, label: 'Mindset quotes' },
];

const ease = [0.22, 1, 0.36, 1] as const;
const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const item = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } } };
const inView = { initial: 'hidden', whileInView: 'show', viewport: { once: true, margin: '-60px' } } as const;

/** Fixed-dark surfaces keep the same look in light and dark mode. */
const DARK = 'border border-[#2E3529] bg-[#20251D] text-[#F5F7F1]';

export default function Landing() {
  useDocumentTitle('');
  const navigate = useNavigate();
  const loadDemo = useAppStore((s) => s.loadDemo);
  const profile = useAppStore((s) => s.profile);
  const [themeOpen, setThemeOpen] = useState(false);
  const signedIn = !!profile;

  const exploreDemo = () => {
    loadDemo();
    toast('Demo data loaded. Have a look around!');
    navigate('/dashboard');
  };
  const startHref = signedIn ? '/dashboard' : '/onboarding';

  return (
    <div className="min-h-dvh overflow-x-hidden">
      <header className="sticky top-0 z-30 border-b border-border bg-ink-950/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-6 xl:px-8">
          <Link to="/" aria-label="FitTrack home"><Logo /></Link>
          <nav className="hidden items-center gap-7 text-sm font-semibold text-fg-muted md:flex" aria-label="Sections">
            <a href="#programs" className="transition hover:text-fg">Programs</a>
            <a href="#features" className="transition hover:text-fg">Features</a>
            <a href="#how" className="transition hover:text-fg">How it works</a>
          </nav>
          <div className="flex items-center gap-1.5">
            <InstallButton />
            <button type="button" onClick={() => setThemeOpen(true)} className="grid h-10 w-10 place-items-center rounded-xl text-fg-muted transition hover:bg-ink-800 hover:text-fg" aria-label="Theme settings" title="Theme">
              <Palette className="h-5 w-5" />
            </button>
            {signedIn
              ? <Link to="/dashboard"><Button size="sm"><LayoutDashboard className="h-4 w-4" /> Dashboard</Button></Link>
              : <Button size="sm" variant="outline" onClick={exploreDemo}>Try the demo</Button>}
          </div>
        </div>
      </header>
      <Modal open={themeOpen} onClose={() => setThemeOpen(false)} title="Theme settings" description="Customise how FitTrack looks">
        <ThemePanel />
      </Modal>

      <main className="mx-auto max-w-[1600px] px-4 pb-16 sm:px-6 lg:px-6 xl:px-8">
        {/* Hero */}
        <section className="grid items-center gap-10 pt-10 sm:pt-14 lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:pt-20">
          <motion.div variants={stagger} initial="hidden" animate="show">
            <motion.div variants={item} className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-ink-850 px-3 py-1.5 text-xs font-semibold text-fg-muted">
              <WifiOff className="h-3.5 w-3.5 text-accent-ink" /> Runs fully in your browser. No accounts, no API keys.
            </motion.div>
            <motion.h1 variants={item} className="font-display text-[56px] font-bold uppercase leading-[0.88] sm:text-7xl lg:text-[92px]">
              {signedIn ? <>Welcome back,<br /><span className="text-accent-ink">{profile.name}.</span></> : <>Train smarter.<br /><span className="text-accent-ink">Track</span> everything.</>}
            </motion.h1>
            <motion.p variants={item} className="mt-5 max-w-lg text-base text-fg-muted sm:text-lg">
              {signedIn
                ? 'Your plan, streak and progress are right where you left them. Jump back in and keep the momentum going.'
                : 'Workouts, nutrition, progress and daily motivation in one private fitness app, personalised to your goal.'}
            </motion.p>
            <motion.div variants={item} className="mt-7 grid gap-3 sm:flex sm:flex-wrap">
              <Link to={startHref} className="sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto">{signedIn ? 'Go to dashboard' : 'Get started free'} <ArrowRight className="h-4 w-4" /></Button>
              </Link>
              {signedIn
                ? <Link to="/workouts"><Button size="lg" variant="outline" className="w-full sm:w-auto">Browse workouts</Button></Link>
                : <Button size="lg" variant="outline" className="w-full sm:w-auto" onClick={exploreDemo}>Explore with demo data</Button>}
            </motion.div>
            <motion.ul variants={item} className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-fg-muted">
              {['No sign-up', 'Works offline', 'Free forever'].map((t) => (
                <li key={t} className="flex items-center gap-1.5"><span className="grid h-5 w-5 place-items-center rounded-full bg-lime-400 text-on-accent"><Check className="h-3 w-3" strokeWidth={3} /></span>{t}</li>
              ))}
            </motion.ul>
          </motion.div>

          <HeroCollage name={profile?.name ?? 'Alex'} />
        </section>

        {/* Stats strip */}
        <motion.section variants={stagger} {...inView} className="card mt-14 grid grid-cols-2 divide-border overflow-hidden sm:mt-20 lg:grid-cols-4 lg:divide-x">
          {STATS.map((s, i) => (
            <motion.div key={s.label} variants={item} className={`p-5 sm:p-6 ${i < 2 ? 'border-b border-border lg:border-b-0' : ''} ${i % 2 === 0 ? 'border-r border-border lg:border-r-0' : ''}`}>
              <p className="num text-4xl font-bold sm:text-5xl">{s.value}<span className="text-accent-ink">+</span></p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-fg-subtle">{s.label}</p>
            </motion.div>
          ))}
        </motion.section>

        {/* Programs */}
        <section id="programs" className="scroll-mt-24 pt-20 sm:pt-28">
          <SectionTitle eyebrow="Programs" title="Train every muscle" text="Pick a body part and get exercises with steps, tips and safety notes, or let the generator mix them for you." />
          <motion.div variants={stagger} {...inView} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {CATEGORIES.map((c) => (
              <motion.div key={c.id} variants={item}>
                <Link to={signedIn ? `/exercises?muscle=${c.id}` : '/onboarding'} className="group block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-400">
                  <ExerciseArt group={c.art} variant="banner" showGroup={false} label={`${c.label} exercises`} className="h-32 rounded-2xl transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[var(--shadow-pop)] sm:h-40" />
                  <div className="mt-2.5 flex items-center justify-between px-1">
                    <p className="font-display text-lg font-bold uppercase tracking-wide">{c.label}</p>
                    <ArrowUpRight className="h-4 w-4 text-fg-subtle transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-fg" />
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-24 pt-20 sm:pt-28">
          <SectionTitle eyebrow="Everything included" title="One app. Whole routine." text="Every feature works on your device with local data, so nothing is locked behind a subscription." />
          <motion.div variants={stagger} {...inView} className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <motion.div key={f.title} variants={item} className="card group relative overflow-hidden p-6 transition duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-pop)]">
                <span className="num absolute right-5 top-4 text-4xl font-bold text-fg-subtle/30">0{i + 1}</span>
                <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-lime-400/15 text-accent-ink transition group-hover:bg-lime-400 group-hover:text-on-accent">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-xl font-bold uppercase tracking-wide">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{f.text}</p>
              </motion.div>
            ))}
          </motion.div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-24 pt-20 sm:pt-28">
          <SectionTitle eyebrow="How it works" title="Ready in a minute" />
          <motion.ol variants={stagger} {...inView} className="grid gap-3 sm:gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <motion.li key={s.title} variants={item} className="card relative p-6">
                <div className="mb-6 flex items-center gap-3">
                  <span className="num grid h-11 w-11 place-items-center rounded-full bg-lime-400 text-xl font-bold text-on-accent">{i + 1}</span>
                  {i < STEPS.length - 1 && <span className="hidden h-px flex-1 bg-border md:block" aria-hidden />}
                </div>
                <h3 className="font-display text-xl font-bold uppercase tracking-wide">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{s.text}</p>
              </motion.li>
            ))}
          </motion.ol>
        </section>

        {/* Final call to action */}
        <motion.section variants={item} {...inView} className={`relative mt-20 overflow-hidden rounded-[28px] p-8 sm:mt-28 sm:p-12 ${DARK}`}>
          <div className="absolute inset-y-0 left-0 w-1.5 bg-lime-400" aria-hidden />
          <Flame className="pointer-events-none absolute -bottom-10 -right-6 h-56 w-56 rotate-[-12deg] text-lime-400 opacity-15" strokeWidth={1.4} aria-hidden />
          <div className="relative max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-lime-400">{signedIn ? 'Keep going' : 'Start today'}</p>
            <h2 className="mt-3 font-display text-4xl font-bold uppercase leading-[0.95] sm:text-6xl">
              {signedIn ? 'Your next session is waiting.' : 'Your first workout is one minute away.'}
            </h2>
            <p className="mt-4 text-[#C9CEC2]">
              {signedIn ? 'Open the dashboard to see today’s workout, rings and mindset.' : 'Answer a few questions and FitTrack builds your plan. Your data never leaves this device.'}
            </p>
            <Link to={startHref} className="mt-7 inline-block">
              <Button size="lg">{signedIn ? 'Open dashboard' : 'Create my plan'} <ArrowRight className="h-4 w-4" /></Button>
            </Link>
          </div>
        </motion.section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-4 px-4 py-8 lg:px-6 xl:px-8 text-xs text-fg-subtle sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Logo />
          <p className="flex items-center gap-1.5"><Lock className="h-3.5 w-3.5" /> Your data is stored only on this device.</p>
          <p className="max-w-sm sm:text-right">General fitness information only. Not a substitute for professional medical advice.</p>
        </div>
      </footer>
    </div>
  );
}

function SectionTitle({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div className="mb-8 flex flex-col gap-3 sm:mb-10 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <p className="eyebrow mb-2 text-accent-ink">{eyebrow}</p>
        <h2 className="font-display text-4xl font-bold uppercase leading-[0.95] sm:text-5xl">{title}</h2>
      </div>
      {text && <p className="max-w-md text-sm text-fg-muted sm:text-base">{text}</p>}
    </div>
  );
}

/** Product preview built from real app pieces: workout banner, activity rings and the mindset card. */
function HeroCollage({ name }: { name: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease, delay: 0.15 }}
      className="relative mx-auto grid w-full max-w-md grid-cols-2 gap-3 sm:gap-4 lg:max-w-none">
      <div className="card group col-span-2 overflow-hidden p-0">
        <ExerciseArt group="legs" variant="banner" title="Leg day builder" label="Leg day workout" className="h-36 rounded-none sm:h-44" />
        <div className="flex items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="eyebrow">Today’s workout</p>
            <p className="truncate text-sm font-semibold text-fg-muted">25 min · 5 exercises · Intermediate</p>
          </div>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-lime-400 text-on-accent" aria-hidden>
            <svg viewBox="0 0 24 24" className="ml-0.5 h-4 w-4" fill="currentColor"><path d="M7 4.5v15l13-7.5z" /></svg>
          </span>
        </div>
      </div>

      <div className="card flex flex-col items-center p-4">
        <p className="eyebrow self-start">Hi, {name}</p>
        <div className="my-3">
          <ActivityRings size={112} stroke={11} rings={[
            { value: 0.78, color: 'var(--color-series-orange)', label: 'Move' },
            { value: 0.62, color: 'var(--color-series-blue)', label: 'Exercise' },
            { value: 0.9, color: 'var(--color-lime-400)', label: 'Steps' },
          ]} />
        </div>
        <div className="grid w-full grid-cols-3 text-center">
          {[['412', 'kcal'], ['28', 'min'], ['7.2k', 'steps']].map(([v, u]) => (
            <div key={u}><p className="num text-base font-bold leading-none">{v}</p><p className="text-[10px] text-fg-subtle">{u}</p></div>
          ))}
        </div>
      </div>

      <div className={`relative flex flex-col justify-between overflow-hidden rounded-[var(--radius-card)] p-4 ${DARK}`}>
        <div className="absolute inset-y-0 left-0 w-1 bg-lime-400" aria-hidden />
        <Quote className="absolute -right-2 -top-2 h-16 w-16 text-[#F5F7F1] opacity-[0.06]" aria-hidden />
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-lime-400">Daily mindset</p>
        <p className="mt-3 font-display text-xl font-bold uppercase leading-[1.05] sm:text-2xl">“Small steps, big changes.”</p>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-[#C9CEC2]"><Flame className="h-3.5 w-3.5 text-[#F28A35]" /> 12-day streak</p>
      </div>

      <motion.div animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 4.5, ease: 'easeInOut' }}
        className="card absolute -top-4 right-3 hidden items-center gap-2 px-3 py-2 shadow-[var(--shadow-pop)] sm:flex">
        <Trophy className="h-4 w-4 text-accent-ink" />
        <span className="num text-sm font-bold">+150 XP</span>
      </motion.div>
    </motion.div>
  );
}
