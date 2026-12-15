export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid h-9 w-9 place-items-center rounded-lg bg-lime-400">
        <svg viewBox="0 0 64 64" className="h-6 w-6" aria-hidden>
          <path d="M8 36h10l6-14 10 26 6-16h16" fill="none" stroke="var(--color-on-accent)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {!compact && <span className="font-display text-2xl font-bold uppercase tracking-wide">Fit<span className="text-accent-ink">Track</span></span>}
    </div>
  );
}
