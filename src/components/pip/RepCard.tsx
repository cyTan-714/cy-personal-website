import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePipClock } from '../../hooks/usePipClock'
import { REP_DONE_AT, REP_MS } from '../../lib/penguinRig'

const REPS = 10
// The ring's circle has a radius of 18, so its outline is 2 x pi x 18, about 113 long
const RING = 2 * Math.PI * 18

// The "Warm-up set · Rep 3 / 10" card that goes with the squatting Pip. It keeps the same beat as
// the squat (REP_MS): the ring fills as Pip goes down and up, and a rep counts once Pip is back up.
// After 10 the set starts again.
export default function RepCard() {
  const { t } = useTranslation()
  const ringRef = useRef<SVGCircleElement>(null)
  const [rep, setRep] = useState(1)

  usePipClock((ms) => {
    // the ring fills as Pip goes down and up, and is full when the rep is done
    const done = Math.min(1, (ms % REP_MS) / REP_MS / REP_DONE_AT)
    if (ringRef.current) ringRef.current.style.strokeDashoffset = String(RING * (1 - done))
    // a rep counts once Pip is back up; after 10 the set starts again
    setRep((Math.floor(ms / REP_MS + (1 - REP_DONE_AT)) % REPS) + 1)
  })

  return (
    <div aria-hidden="true" className="wake-card mt-3 grid min-w-56 grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1 rounded-2xl py-2.5 pr-4 pl-2.5 text-left">
      <div className="relative row-span-2 size-12">
        <svg viewBox="0 0 46 46" className="size-full -rotate-90">
          <defs>
            <linearGradient id="wake-ring">
              <stop offset="0" style={{ stopColor: 'var(--wake-a)' }} />
              <stop offset="1" style={{ stopColor: 'var(--wake-b)' }} />
            </linearGradient>
          </defs>
          <circle cx="23" cy="23" r="18" fill="none" strokeWidth="4.5" className="stroke-accent-500/20" />
          <circle ref={ringRef} cx="23" cy="23" r="18" fill="none" stroke="url(#wake-ring)" strokeWidth="4.5" strokeLinecap="round" strokeDasharray={RING} strokeDashoffset={RING} />
        </svg>
        <svg viewBox="0 0 24 24" className="wake-accent absolute inset-0 m-auto size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12" />
        </svg>
      </div>
      <span className="self-end text-[0.65rem] leading-none font-bold tracking-[0.12em] text-slate-500 uppercase dark:text-slate-400">{t('auth.wakeSet')}</span>
      <span className="flex items-baseline gap-1 self-start font-display text-xl leading-tight font-extrabold text-slate-900 dark:text-white">
        {t('auth.wakeRep')}
        {/* a new key each rep, so the number pops again */}
        <span key={rep} className="wake-pop tabular-nums">{rep}</span>
        <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">/ {REPS}</span>
      </span>
      <div className="col-span-2 mt-1.5 grid grid-cols-10 gap-1">
        {Array.from({ length: REPS }, (_, i) => (
          <span key={i} className={i < rep ? 'wake-segment h-1.5 rounded-full' : 'h-1.5 rounded-full bg-slate-400/25'} />
        ))}
      </div>
    </div>
  )
}
