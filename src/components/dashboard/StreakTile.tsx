import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { addDays, type ActivityDay, type StreakSummary } from '../../lib/tracker'
import DashTile from './DashTile'

type Props = {
  streak: StreakSummary
  target: number // your weekly target
  days: ActivityDay[] // the activity grid's days, to count the last 10 weeks
  thisWeek: string // this week's Monday, like "2026-11-30"
  className?: string
}

const WEEKS_SHOWN = 10

// The weeks in a row that reached your weekly target, your best run, and small bars for the
// sessions of the last 10 weeks (this week in the accent colour). Below sm the tile is half a phone
// wide, so the sentence about the rule hides behind an ⓘ button that shows it in a bubble.
export default function StreakTile({ streak, target, days, thisWeek, className }: Props) {
  const { t } = useTranslation()
  const byDay = new Map(days.map((day) => [day.date, day.sessions]))
  const counts = Array.from({ length: WEEKS_SHOWN }, (_, index) => {
    const monday = addDays(thisWeek, (index - (WEEKS_SHOWN - 1)) * 7)
    return Array.from({ length: 7 }, (_, day) => byDay.get(addDays(monday, day)) ?? 0).reduce((sum, count) => sum + count, 0)
  })
  const highest = Math.max(target, ...counts, 1)
  const rule = `${streak.weeks > 0 ? t('tracker.dashboard.streakRule', { count: target }) : t('tracker.dashboard.streakStart', { count: target })}${
    streak.best > streak.weeks ? ` ${t('tracker.dashboard.bestRun', { count: streak.best })}` : ''
  }`

  // The bubble on phones, and the box around the number, ⓘ and bubble: a tap outside it closes the bubble
  const [explaining, setExplaining] = useState(false)
  const explainer = useRef<HTMLDivElement>(null)

  // While the bubble is open, a tap anywhere else or Escape closes it. The listeners only exist while
  // it's open, and the cleanup removes them (like removeEventListener in plain JavaScript).
  useEffect(() => {
    if (!explaining) return
    function tapped(event: PointerEvent) {
      if (!explainer.current?.contains(event.target as Node)) setExplaining(false)
    }
    function pressed(event: KeyboardEvent) {
      if (event.key === 'Escape') setExplaining(false)
    }
    document.addEventListener('pointerdown', tapped)
    document.addEventListener('keydown', pressed)
    return () => {
      document.removeEventListener('pointerdown', tapped)
      document.removeEventListener('keydown', pressed)
    }
  }, [explaining])

  return (
    <DashTile
      title={t('tracker.dashboard.streak')}
      aside={
        <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
          </svg>
        </span>
      }
      className={className}
      compact
    >
      <div ref={explainer} className="relative">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-display text-4xl leading-none font-bold tracking-tight text-slate-900 sm:text-6xl dark:text-white">{streak.weeks}</span>
          {/* "weeks" and the ⓘ stay together, so a two-digit streak doesn't push the ⓘ onto its own line */}
          <span className="inline-flex items-baseline gap-1">
            <span className="font-display text-base font-semibold text-slate-900 sm:text-xl dark:text-white">{t('tracker.dashboard.weekWord', { count: streak.weeks })}</span>
            {/* Phones only. A 44px tap area that takes up only the icon's room, thanks to the negative margins. */}
            <button
              type="button"
              aria-label={t('tracker.dashboard.streakInfo')}
              aria-expanded={explaining}
              aria-controls={explaining ? 'streak-rule' : undefined}
              onClick={() => setExplaining(!explaining)}
              className="-mx-3 -my-3 inline-flex size-11 items-center justify-center self-center rounded-full text-slate-400 hover:text-slate-600 sm:hidden dark:text-slate-500 dark:hover:text-slate-300"
            >
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 16v-4" />
                <path d="M12 8h.01" />
              </svg>
            </button>
          </span>
        </p>
        {explaining && (
          <p
            id="streak-rule"
            className="absolute top-full right-0 left-0 z-10 mt-2 rounded-xl bg-slate-900 px-3 py-2 text-[13px] leading-snug text-white shadow-lg sm:hidden dark:bg-slate-100 dark:text-slate-900"
          >
            {rule}
          </p>
        )}
      </div>
      <p className="desk-hide mt-3 text-sm leading-relaxed max-sm:hidden">{rule}</p>
      <div className="mt-auto pt-4">
        <div
          role="img"
          aria-label={t('tracker.dashboard.weeksChart', { counts: counts.slice(0, -1).join(', '), current: counts[counts.length - 1] })}
          className="flex h-11 items-end gap-1.5"
        >
          {counts.map((count, index) => (
            <span
              key={index}
              className={`min-h-0.5 flex-1 rounded-t-[3px] ${index === counts.length - 1 ? 'phone-glow bg-accent-600 dark:bg-accent-400' : 'bg-slate-300 dark:bg-slate-700'}`}
              style={{ height: `${(count / highest) * 100}%` }}
            />
          ))}
        </div>
      </div>
    </DashTile>
  )
}
