import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsDark } from '../hooks/useIsDark'
import { penguinScene, REP_DONE_AT, REP_MS, toSvgNode } from '../lib/penguinRig'

const REPS = 10
// The ring's circle has a radius of 18, so its outline is 2 x pi x 18, about 113 long
const RING = 2 * Math.PI * 18

// What a member sees while the free API server wakes up (RequireAuth, while the sign-in check runs):
// Pip the penguin squatting a barbell, "Waking up the server" in 3D letters, and a warm-up card that
// counts Pip's reps. Pip is drawn in code (lib/penguinRig), 60 times a second. Members who asked
// their phone for less motion get a still Pip and a still card.
export default function WakeScreen() {
  const { t } = useTranslation()
  const dark = useIsDark()
  const sceneRef = useRef<SVGGElement>(null)
  const ringRef = useRef<SVGCircleElement>(null)
  const [rep, setRep] = useState(1)
  // how far into its reps Pip was, kept when the theme changes so a switch doesn't restart the rep
  const clock = useRef(0)

  useEffect(() => {
    const scene = sceneRef.current
    const ring = ringRef.current
    if (!scene || !ring) return
    const draw = (ms: number) => {
      scene.replaceChildren(...penguinScene(ms, dark).map(toSvgNode))
      // the ring fills as Pip goes down and up, and is full when the rep is done
      const done = Math.min(1, (ms % REP_MS) / REP_MS / REP_DONE_AT)
      ring.style.strokeDashoffset = String(RING * (1 - done))
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      draw(0)
      return
    }
    const start = performance.now() - clock.current
    let frame = 0
    let counted = 0
    const tick = (now: number) => {
      const ms = now - start
      draw(ms)
      // a rep counts once Pip is back up; after 10 the set starts again
      const reps = Math.floor(ms / REP_MS + (1 - REP_DONE_AT))
      if (reps !== counted) {
        counted = reps
        setRep((reps % REPS) + 1)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      clock.current = performance.now() - start
    }
  }, [dark])

  return (
    // appear-late: a quick sign-in check is over before this shows, so it doesn't flash
    <div
      aria-live="polite"
      className="wake-colors appear-late flex flex-col items-center px-4 py-12 text-center"
    >
      <div className="relative size-60 sm:size-64" aria-hidden="true">
        <div className="wake-halo absolute inset-x-2 top-5 bottom-8 rounded-full blur-md" />
        <svg viewBox="-46 -60 92 90" className="relative size-full overflow-visible">
          <defs>
            <filter id="pip-blur" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2" />
            </filter>
          </defs>
          <g ref={sceneRef} />
        </svg>
      </div>

      <p className="mt-3 font-display text-2xl font-extrabold tracking-tight">
        <span className="wake-title">{t('auth.wakeTitle')}</span>
        <span aria-hidden="true" className="wake-accent">
          <span className="wake-dot">.</span>
          <span className="wake-dot [animation-delay:150ms]">.</span>
          <span className="wake-dot [animation-delay:300ms]">.</span>
        </span>
      </p>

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
            <span
              key={i}
              className={i < rep ? 'wake-segment h-1.5 rounded-full' : 'h-1.5 rounded-full bg-slate-400/25'}
            />
          ))}
        </div>
      </div>

      <p className="mt-3 max-w-xs text-sm text-slate-500 dark:text-slate-400">{t('auth.wakeNote')}</p>
    </div>
  )
}
