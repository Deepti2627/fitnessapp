import { AnimatePresence, motion } from 'framer-motion';
import { Flame, MoreHorizontal, Palette, X } from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useXp, useStreak } from '@/hooks/useFitnessData';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/cn';
import { ProgressBar } from '@/components/ui/ProgressRing';
import { PageSkeleton } from '@/components/ui/Feedback';
import { Modal } from '@/components/ui/Modal';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ThemePanel } from '@/features/settings/ThemePanel';
import { StepCounterBadge } from '@/features/steps/StepCounter';
import { ACCOUNT_ITEMS, MOBILE_PRIMARY, NAV_ITEMS, type NavItem } from './nav';
import { Logo } from './Logo';

function SideLink({ item }: { item: NavItem }) {
  const Icon = item.icon;
  return (
    <NavLink to={item.to} end={item.to === '/'}
      className={({ isActive }) => cn(
        'group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition',
        isActive ? 'text-on-accent' : 'text-fg-muted hover:bg-ink-800 hover:text-fg',
      )}>
      {({ isActive }) => (
        <>
          {isActive && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl bg-lime-400" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
          <Icon className={cn('relative h-[18px] w-[18px]', !isActive && 'text-fg-subtle group-hover:text-fg')} />
          <span className="relative">{item.label}</span>
        </>
      )}
    </NavLink>
  );
}

function Avatar({ size = 'h-10 w-10 text-base' }: { size?: string }) {
  const name = useAppStore((s) => s.profile?.name ?? '?');
  return <span className={cn('grid shrink-0 place-items-center rounded-full bg-[#20251D] font-display font-bold uppercase text-[#B9F432]', size)}>{name.charAt(0)}</span>;
}

function ProfileCard({ onTheme }: { onTheme: () => void }) {
  const name = useAppStore((s) => s.profile?.name ?? '');
  const { level, title, xpIntoLevel, xpForNext, progress } = useXp();
  const streak = useStreak();
  return (
    <div className="rounded-2xl border border-border bg-ink-800 p-3.5">
      <div className="flex items-center gap-3">
        <Link to="/profile" className="flex min-w-0 flex-1 items-center gap-3 rounded-xl">
          <Avatar />
          <span className="min-w-0">
            <span className="block truncate font-semibold">{name}</span>
            <span className="block truncate text-xs text-fg-subtle">Level {level} · {title}</span>
          </span>
        </Link>
        <button onClick={onTheme} className="grid h-9 w-9 place-items-center rounded-xl text-fg-muted transition hover:bg-ink-700 hover:text-fg" aria-label="Theme settings"><Palette className="h-[18px] w-[18px]" /></button>
      </div>
      <Link to="/challenges" className="mt-3 block">
        <div className="mb-1.5 flex items-center justify-between text-[11px]">
          <span className="num text-fg-muted">{xpIntoLevel} / {xpForNext} XP</span>
          <span className="flex items-center gap-1 font-bold text-orange-ink" title="Workout streak"><Flame className="h-3.5 w-3.5" /> {streak} day{streak === 1 ? '' : 's'}</span>
        </div>
        <ProgressBar value={progress} height={6} />
      </Link>
    </div>
  );
}

function Sidebar({ onTheme }: { onTheme: () => void }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-ink-900 px-4 py-4 lg:flex">
      <div className="mb-5 flex items-center justify-between gap-2 px-2"><Link to="/" aria-label="FitTrack home"><Logo /></Link><StepCounterBadge /></div>
      <nav className="mb-3 flex flex-1 flex-col gap-0.5 overflow-y-auto" aria-label="Main">
        <p className="eyebrow mb-1.5 px-3">Train</p>
        {NAV_ITEMS.map((item) => <SideLink key={item.to} item={item} />)}
        <p className="eyebrow mb-1 mt-4 px-3">Account</p>
        {ACCOUNT_ITEMS.map((item) => <SideLink key={item.to} item={item} />)}
      </nav>
      <ProfileCard onTheme={onTheme} />
    </aside>
  );
}

function MobileNav({ onTheme }: { onTheme: () => void }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const { pathname } = useLocation();
  const primary = NAV_ITEMS.filter((n) => MOBILE_PRIMARY.includes(n.to));
  const more = [...NAV_ITEMS.filter((n) => !MOBILE_PRIMARY.includes(n.to)), ...ACCOUNT_ITEMS];
  const moreActive = more.some((m) => pathname.startsWith(m.to));
  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  return (
    <>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-ink-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5 px-1">
          {primary.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} className={({ isActive }) => cn('flex flex-col items-center gap-1 py-2 text-[10px] font-bold uppercase tracking-wide', isActive ? 'text-fg' : 'text-fg-subtle')}>
                {({ isActive }) => (
                  <>
                    <span className="relative grid h-8 w-14 place-items-center">
                      {isActive && <motion.span layoutId="mnav" className="absolute inset-0 rounded-full bg-lime-400" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                      <Icon className={cn('relative h-5 w-5', isActive && 'text-on-accent')} />
                    </span>
                    {item.label}
                  </>
                )}
              </NavLink>
            );
          })}
          <button onClick={() => setMoreOpen(true)} className={cn('flex flex-col items-center gap-1 py-2 text-[10px] font-bold uppercase tracking-wide', moreActive ? 'text-fg' : 'text-fg-subtle')} aria-haspopup="dialog">
            <span className={cn('grid h-8 w-14 place-items-center rounded-full', moreActive && 'bg-lime-400 text-on-accent')}><MoreHorizontal className="h-5 w-5" /></span>
            More
          </button>
        </div>
      </nav>
      <AnimatePresence>
        {moreOpen && (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-scrim backdrop-blur-sm" onClick={() => setMoreOpen(false)} />
            <motion.div role="dialog" aria-label="More pages" className="absolute inset-x-0 bottom-0 rounded-t-3xl border-t border-border bg-ink-850 p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]"
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 320 }}>
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-ink-600" />
              <div className="mb-4 flex items-center justify-between">
                <p className="font-display text-2xl font-bold uppercase">More</p>
                <button onClick={() => setMoreOpen(false)} className="grid h-9 w-9 place-items-center rounded-xl text-fg-muted hover:bg-ink-800" aria-label="Close"><X className="h-5 w-5" /></button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {more.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => cn('flex flex-col items-center gap-2 rounded-2xl border p-4 text-xs font-bold', isActive ? 'border-lime-400 bg-lime-400 text-on-accent' : 'border-border bg-ink-800 text-fg-muted')}>
                      <Icon className="h-5 w-5" /> {item.label}
                    </NavLink>
                  );
                })}
              </div>
              <div className="mt-4"><ProfileCard onTheme={() => { setMoreOpen(false); onTheme(); }} /></div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function DemoBanner() {
  const isDemo = useAppStore((s) => s.isDemo);
  if (!isDemo) return null;
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-series-blue/25 bg-series-blue/10 px-4 py-2.5 text-xs text-blue-ink">
      <span>You're exploring with demo data. Everything works and is saved in this browser.</span>
      <Link to="/settings" className="font-bold underline-offset-2 hover:underline">Start fresh</Link>
    </div>
  );
}

export function AppShell() {
  const { pathname } = useLocation();
  const [themeOpen, setThemeOpen] = useState(false);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  const openTheme = () => setThemeOpen(true);
  return (
    <div className="min-h-dvh">
      <Sidebar onTheme={openTheme} />
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-ink-900/90 px-4 py-3 backdrop-blur-xl lg:hidden">
        <Link to="/" aria-label="FitTrack home"><Logo /></Link>
        <div className="flex items-center gap-1.5">
          <Link to="/dashboard" aria-label="Steps counted with your phone"><StepCounterBadge /></Link>
          <button onClick={openTheme} className="grid h-10 w-10 place-items-center rounded-xl text-fg-muted hover:bg-ink-800" aria-label="Theme settings"><Palette className="h-5 w-5" /></button>
          <Link to="/profile" aria-label="Profile"><Avatar size="h-9 w-9 text-sm" /></Link>
        </div>
      </header>
      <main className="min-h-dvh pb-28 lg:pb-12 lg:pl-64">
        <div className="mx-auto max-w-[1600px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-8">
          <DemoBanner />
          <ErrorBoundary key={pathname}>
            <Suspense fallback={<PageSkeleton />}>
              <motion.div key={pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
                <Outlet />
              </motion.div>
            </Suspense>
          </ErrorBoundary>
        </div>
      </main>
      <MobileNav onTheme={openTheme} />
      <Modal open={themeOpen} onClose={() => setThemeOpen(false)} title="Theme settings" description="Customise how FitTrack looks">
        <ThemePanel />
      </Modal>
    </div>
  );
}
