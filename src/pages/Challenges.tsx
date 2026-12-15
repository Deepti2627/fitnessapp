import { Award, Calendar, Check, Crown, Droplet, Dumbbell, Flame, Footprints, Lock, Medal, Moon, Star, Sunrise, Target, Timer, Trophy, UtensilsCrossed, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { useMemo } from 'react';
import { PageHeader } from '@/components/ui/Feedback';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ProgressBar, ProgressRing } from '@/components/ui/ProgressRing';
import { Tag } from '@/components/ui/Chip';
import { celebrate } from '@/components/ui/Celebration';
import { useBadges, useChallenges, useStreak, useXp } from '@/hooks/useFitnessData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAppStore } from '@/store/useAppStore';
import { longestStreak } from '@/lib/stats';
import { xpForLevel, type ChallengeStatus } from '@/lib/gamification';
import { cn } from '@/lib/cn';

const CHALLENGE_ICONS = { footprints: Footprints, droplet: Droplet, timer: Timer, dumbbell: Dumbbell, utensils: UtensilsCrossed, flame: Flame, calendar: Calendar, target: Target };
const BADGE_ICONS = { trophy: Trophy, flame: Flame, droplet: Droplet, footprints: Footprints, zap: Zap, sunrise: Sunrise, moon: Moon, star: Star, crown: Crown, utensils: UtensilsCrossed, medal: Medal, award: Award };

function ChallengeRow({ c, index }: { c: ChallengeStatus; index: number }) {
  const claim = useAppStore((s) => s.claimChallenge);
  const Icon = CHALLENGE_ICONS[c.def.icon];
  const onClaim = () => {
    claim(c.key, c.def.id, c.def.xp);
    celebrate({ title: 'Challenge complete!', subtitle: c.def.title, xp: c.def.xp });
  };
  return (
    <motion.li initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }}
      className={cn('card flex items-center gap-4 p-4', c.complete && !c.claimed && 'border-lime-400/40 ring-1 ring-lime-400/60')}>
      <div className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-xl', c.claimed ? 'bg-lime-400 text-on-accent' : 'bg-white/[0.05] text-accent-ink')}>
        {c.claimed ? <Check className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate font-semibold">{c.def.title}</p>
          <span className="num shrink-0 text-xs font-bold text-accent-ink">+{c.def.xp} XP</span>
        </div>
        <p className="truncate text-xs text-fg-muted">{c.def.description}</p>
        <div className="mt-2 flex items-center gap-3">
          <ProgressBar value={c.pct} height={6} className="flex-1" />
          <span className="num shrink-0 text-[11px] text-fg-subtle">{Math.min(c.value, c.def.target).toLocaleString()}/{c.def.target.toLocaleString()} {c.def.unit}</span>
        </div>
      </div>
      {c.claimed ? <Tag tone="lime">Claimed</Tag> : <Button size="sm" disabled={!c.complete} onClick={onClaim}>{c.complete ? 'Claim' : `${Math.round(c.pct * 100)}%`}</Button>}
    </motion.li>
  );
}

export default function Challenges() {
  useDocumentTitle('Challenges');
  const { xp, level, title, xpIntoLevel, xpForNext, progress } = useXp();
  const challenges = useChallenges();
  const badges = useBadges();
  const streak = useStreak();
  const sessions = useAppStore((s) => s.sessions);
  const best = useMemo(() => longestStreak(sessions), [sessions]);
  const daily = challenges.filter((c) => c.def.period === 'daily');
  const weekly = challenges.filter((c) => c.def.period === 'weekly');
  const unlocked = badges.filter((b) => b.unlocked).length;
  const readyToClaim = challenges.filter((c) => c.complete && !c.claimed).length;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Play" title="Challenges & rewards" description="Complete challenges to earn XP, level up and unlock badges. Daily challenges reset at midnight, weekly ones on Monday." />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card className="relative overflow-hidden p-6">
          <div className="relative flex flex-col items-center gap-6 sm:flex-row">
            <ProgressRing value={progress} size={150} stroke={12} label={`Level ${level} progress`}>
              <div><p className="eyebrow">Level</p><p className="num text-5xl font-bold leading-none">{level}</p></div>
            </ProgressRing>
            <div className="flex-1 text-center sm:text-left">
              <p className="font-display text-2xl font-bold">{title}</p>
              <p className="num mt-1 text-sm text-fg-muted">{xp.toLocaleString()} XP total · {(xpForNext - xpIntoLevel).toLocaleString()} XP to level {level + 1}</p>
              <ProgressBar value={progress} className="mt-4" />
              <p className="num mt-1.5 text-xs text-fg-subtle">{xpIntoLevel} / {xpForNext} XP · next title at level {level % 2 === 0 ? level + 1 : level + 2}</p>
              {readyToClaim > 0 && <p className="mt-3 text-sm font-semibold text-accent-ink">{readyToClaim} reward{readyToClaim > 1 ? 's' : ''} ready to claim</p>}
            </div>
          </div>
        </Card>
        <div className="grid grid-cols-2 gap-4">
          <Card className="flex flex-col justify-between ">
            <Flame className="h-6 w-6 text-series-orange" />
            <div><p className="num mt-4 text-4xl font-bold">{streak}</p><p className="text-sm text-fg-muted">Current streak</p></div>
          </Card>
          <Card className="flex flex-col justify-between">
            <Trophy className="h-6 w-6 text-accent-ink" />
            <div><p className="num mt-4 text-4xl font-bold">{best}</p><p className="text-sm text-fg-muted">Longest streak</p></div>
          </Card>
          <Card className="col-span-2 flex items-center justify-between">
            <div><p className="num text-2xl font-bold">{unlocked}/{badges.length}</p><p className="text-sm text-fg-muted">Badges unlocked</p></div>
            <div className="num text-right text-xs text-fg-subtle">XP for level 10:<br /><span className="font-semibold text-fg">{xpForLevel(10).toLocaleString()}</span></div>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-semibold">Daily challenges <Tag>Resets at midnight</Tag></h2>
          <ul className="space-y-3">{daily.map((c, i) => <ChallengeRow key={c.key} c={c} index={i} />)}</ul>
        </section>
        <section>
          <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-semibold">Weekly challenges <Tag>Resets Monday</Tag></h2>
          <ul className="space-y-3">{weekly.map((c, i) => <ChallengeRow key={c.key} c={c} index={i} />)}</ul>
        </section>
      </div>

      <section>
        <h2 className="mb-3 font-display text-lg font-semibold">Achievement badges</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
          {badges.map((b, i) => {
            const Icon = BADGE_ICONS[b.icon];
            return (
              <motion.div key={b.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.03 }}
                className={cn('card flex flex-col items-center p-4 text-center', !b.unlocked && 'opacity-55')} title={b.description}>
                <div className={cn('relative mb-3 grid h-14 w-14 place-items-center rounded-2xl', b.unlocked ? 'bg-lime-400 text-on-accent' : 'bg-white/[0.05] text-fg-subtle')}>
                  <Icon className="h-6 w-6" />
                  {!b.unlocked && <Lock className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-ink-850 p-0.5 text-fg-subtle" />}
                </div>
                <p className="text-sm font-semibold">{b.name}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-fg-subtle">{b.description}</p>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
