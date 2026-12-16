import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { addDays, formatDate, formatMinutes, type ActivityDay, type Dashboard } from '../../lib/tracker'
import DashTile from './DashTile'

type Props = {
  activity: Dashboard['activity']
  today: string // today in Malaysia, like "2026-12-03"
  aside?: ReactNode // beside the title instead of the session count, as on the public tracker page
  className?: string // where it sits on Home
}

const WEEKS = 52
// A week's column: a 12px dot plus a 4px gap. The month names are placed with it too.
const COLUMN = 16

// The colour of a trained day by how long its sessions took: under 50 minutes, under 75, under 105,
// then longer. One light-to-dark accent, and its own steps in dark mode, where longer is brighter.
const SHADES = [
  '',
  'bg-accent-200 dark:bg-accent-900',
  'bg-accent-400 dark:bg-accent-700',
  'bg-accent-600 dark:bg-accent-500',
  'bg-accent-800 dark:bg-accent-300',
]
const NO_LENGTH = 'border-[1.5px] border-accent-500 bg-transparent dark:border-accent-400'

// A day's level: 0 rest, 1-4 by length, or 'unknown' when every session was added without a length
function levelOf(day: ActivityDay | undefined): number | 'unknown' {
  if (!day || day.sessions === 0) return 0
  if (day.minutes === 0) return 'unknown'
  if (day.minutes < 50) return 1
  if (day.minutes < 75) return 2
  if (day.minutes < 105) return 3
  return 4
}

function dotClass(level: number | 'unknown') {
  if (level === 'unknown') return NO_LENGTH
  if (level === 0) return 'act-rest'
  return `act-on ${SHADES[level]} ${level === 4 ? 'act-max' : ''}`
}

// A year of training (Part 100): one dot a day, 52 weeks of columns from Monday to Sunday. Rest days
// are pressed-in dots, trained days the accent (darker for longer), days without a length an outline.
// The grid scrolls sideways when the tile is narrower than the year: the scrollbar is hidden, round
// arrows at its sides move it, and the left edge fades while there's more to the left. Point at or
// tap a dot to read its day in place of the legend.
export default function ActivityTile({ activity, today, aside, className }: Props) {
  const { t } = useTranslation()
  const [active, setActive] = useState<string | null>(null)
  const [canLeft, setCanLeft] = useState(false)
  const [canRight, setCanRight] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)

  function updateArrows() {
    const element = scroller.current
    if (!element) return
    setCanLeft(element.scrollLeft > 4)
    setCanRight(element.scrollLeft + element.clientWidth < element.scrollWidth - 4)
  }

  // It starts scrolled to the latest weeks. Scrolling is outside React, so it happens in an effect,
  // and the arrows follow the width when the window is resized.
  useEffect(() => {
    const element = scroller.current
    if (!element) return
    element.scrollLeft = element.scrollWidth
    updateArrows()
    const observer = new ResizeObserver(updateArrows)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  function scrollBy(direction: -1 | 1) {
    scroller.current?.scrollBy({ left: direction * COLUMN * 8, behavior: 'smooth' })
  }

  const byDate = new Map(activity.days.map((day) => [day.date, day]))
  const weeks = Array.from({ length: WEEKS }, (_, week) => Array.from({ length: 7 }, (_, day) => addDays(activity.from, week * 7 + day)))
  // A month's name over the week its first day is in, skipped when it would crowd the one before
  const monthLabels: { week: number; label: string }[] = []
  weeks.forEach((days, week) => {
    const first = days.find((day) => day.endsWith('-01'))
    if (!first) return
    const previous = monthLabels[monthLabels.length - 1]
    if (previous && week - previous.week < 3) return
    monthLabels.push({ week, label: formatDate(first, { month: 'short' }) })
  })
  const weekdayNames = weeks[0].map((day) => formatDate(day, { weekday: 'short' }))

  // "Mon, Nov 30 · 52 min", "Wed, Dec 2 · 2 sessions · 1 h 50 min", "· length not recorded" or "· rest day"
  function describe(date: string) {
    const day = byDate.get(date)
    const parts = [formatDate(date)]
    if (!day) {
      parts.push(t('tracker.dashboard.restDay'))
    } else {
      if (day.sessions > 1) parts.push(t('tracker.dashboard.sessionCount', { count: day.sessions }))
      if (day.minutes > 0) parts.push(formatMinutes(day.minutes))
      if (day.untimed > 0) {
        parts.push(day.minutes > 0 ? t('tracker.dashboard.plusUntimed', { count: day.untimed }) : t('tracker.log.noLength'))
      }
    }
    return parts.join(' · ')
  }

  // A mouse leaving the grid clears the reading. A finger lifting off doesn't, so a tap keeps it.
  function handlePointerLeave(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse') setActive(null)
  }

  const arrow = 'act-arrow flex size-6 shrink-0 items-center justify-center rounded-full text-slate-600 transition-opacity disabled:invisible dark:text-slate-300'

  return (
    <DashTile
      className={className}
      title={t('tracker.dashboard.activity')}
      aside={
        aside ?? (
          <p className="text-right leading-tight">
            <strong className="font-display block text-[1.6rem] leading-none font-bold tracking-tight text-slate-900 dark:text-white">
              {t('tracker.dashboard.sessionCount', { count: activity.sessions })}
            </strong>
            <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{t('tracker.dashboard.inLastYear')}</span>
          </p>
        )
      }
    >
      <div className="mt-1 flex items-center gap-1.5">
        <button type="button" onClick={() => scrollBy(-1)} disabled={!canLeft} aria-label={t('tracker.dashboard.activityEarlier')} className={arrow}>
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        {/* The weekday names have their own column, so they stay put while the weeks scroll */}
        <div aria-hidden="true" className="flex shrink-0 flex-col gap-1 pt-6 text-[11px] leading-3 text-slate-500 dark:text-slate-400">
          {weekdayNames.map((name, index) => (
            <span key={index} className="h-3">
              {index % 2 === 0 && index < 6 ? name : ''}
            </span>
          ))}
        </div>
        <div ref={scroller} onScroll={updateArrows} className={`act-scroll min-w-0 flex-1 overflow-x-auto ${canLeft ? 'act-fade' : ''}`}>
          <div
            role="img"
            aria-label={t('tracker.dashboard.activityLabel', { count: activity.sessions })}
            onPointerLeave={handlePointerLeave}
            className="inline-flex flex-col gap-1.5 pr-5"
          >
            <div aria-hidden="true" className="relative h-4">
              {monthLabels.map(({ week, label }) => (
                <span
                  key={week}
                  style={{ left: week * COLUMN }}
                  className="absolute top-0 text-[11px] leading-4 font-medium whitespace-nowrap text-slate-500 dark:text-slate-400"
                >
                  {label}
                </span>
              ))}
            </div>
            <div aria-hidden="true" className="flex gap-1 p-0.5">
              {weeks.map((days, week) => (
                <div key={week} className="flex flex-col gap-1">
                  {days.map((date) => {
                    const later = date > today
                    return (
                      <span
                        key={date}
                        onPointerEnter={later ? undefined : () => setActive(date)}
                        onPointerDown={later ? undefined : () => setActive(date)}
                        className={`block size-3 rounded-full transition-transform ${later ? '' : dotClass(levelOf(byDate.get(date)))} ${
                          date === today ? 'outline-2 outline-offset-1 outline-accent-500' : ''
                        } ${date === active ? 'scale-125 outline-1 outline-offset-1 outline-slate-900 dark:outline-white' : ''}`}
                      />
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
        <button type="button" onClick={() => scrollBy(1)} disabled={!canRight} aria-label={t('tracker.dashboard.activityLater')} className={arrow}>
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>
      {/* The day you point at or tap, in place of the legend */}
      <div className="mt-3 flex min-h-5 flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-slate-500 dark:text-slate-400">
        <p aria-live="polite" className={active ? 'text-[13px] font-medium text-slate-900 dark:text-white' : 'sr-only'}>
          {active ? describe(active) : ''}
        </p>
        {!active && (
          <>
            <span aria-hidden="true" className="flex items-center gap-1.5">
              <span className="mr-0.5">{t('tracker.dashboard.shorter')}</span>
              <span className="act-rest size-2.5 rounded-full" />
              {SHADES.slice(1).map((shade, index) => (
                <span key={shade} className={`act-on size-2.5 rounded-full ${shade} ${index === 3 ? 'act-max' : ''}`} />
              ))}
              <span className="ml-0.5">{t('tracker.dashboard.longer')}</span>
            </span>
            <span aria-hidden="true" className="flex items-center gap-1.5">
              <span className={`size-2.5 rounded-full ${NO_LENGTH}`} />
              {t('tracker.dashboard.untimedNote')}
            </span>
          </>
        )}
      </div>
    </DashTile>
  )
}
