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

// The shade of a day by how long its sessions took: none, under 50 minutes, under 75, under 105,
// then longer. One light-to-dark green, and its own steps in dark mode, where longer is brighter.
const SHADES = [
  'bg-slate-100 dark:bg-slate-800',
  'bg-accent-200 dark:bg-accent-900',
  'bg-accent-400 dark:bg-accent-700',
  'bg-accent-600 dark:bg-accent-500',
  'bg-accent-800 dark:bg-accent-300',
]

// A day's shade. A day whose sessions were all added without a length gets the lightest green:
// you trained, but how long isn't known.
function levelOf(day: ActivityDay | undefined) {
  if (!day || day.sessions === 0) return 0
  if (day.minutes === 0 || day.minutes < 50) return 1
  if (day.minutes < 75) return 2
  if (day.minutes < 105) return 3
  return 4
}

// A year of training: one square a day, 52 weeks of columns from Monday to Sunday, darker for
// longer sessions. Point at a square to read its day above the grid.
export default function ActivityTile({ activity, today, aside, className }: Props) {
  const { t } = useTranslation()
  const [active, setActive] = useState<string | null>(null)
  const scroller = useRef<HTMLDivElement>(null)

  // On a phone the grid is wider than the screen; it starts scrolled to the latest weeks.
  // Scrolling is outside React, so it happens in an effect.
  useEffect(() => {
    const element = scroller.current
    if (element) element.scrollLeft = element.scrollWidth
  }, [])

  const byDate = new Map(activity.days.map((day) => [day.date, day]))
  const weeks = Array.from({ length: WEEKS }, (_, week) => Array.from({ length: 7 }, (_, day) => addDays(activity.from, week * 7 + day)))
  // A month's name over the week its first day is in
  const monthLabels = weeks.map((days) => {
    const first = days.find((day) => day.endsWith('-01'))
    return first ? formatDate(first, { month: 'short' }) : ''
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

  return (
    <DashTile
      className={className}
      title={t('tracker.dashboard.activity')}
      aside={
        aside ?? (
          <p className="text-sm">
            <strong className="font-semibold text-slate-900 dark:text-white">{t('tracker.dashboard.sessionCount', { count: activity.sessions })}</strong>{' '}
            {t('tracker.dashboard.inLastYear')}
          </p>
        )
      }
    >
      <p aria-live="polite" className="desk-hint min-h-5 text-sm">
        {active ? describe(active) : <span className="text-slate-500 dark:text-slate-400">{t('tracker.dashboard.activityHint')}</span>}
      </p>
      <div ref={scroller} className="mt-3 overflow-x-auto pb-1">
        <div
          role="img"
          aria-label={t('tracker.dashboard.activityLabel', { count: activity.sessions })}
          onPointerLeave={handlePointerLeave}
          className="inline-flex flex-col gap-1.5 pr-1"
        >
          <div aria-hidden="true" className="flex h-4 gap-0.75 pl-8">
            {monthLabels.map((label, index) => (
              <span key={index} className="w-3 shrink-0 overflow-visible text-[11px] leading-4 whitespace-nowrap text-slate-500 dark:text-slate-400">
                {label}
              </span>
            ))}
          </div>
          <div aria-hidden="true" className="flex gap-0.75">
            {/* The weekday names stay put while the weeks scroll under them */}
            <div className="sticky left-0 z-10 flex w-7.25 shrink-0 flex-col gap-0.75 bg-white text-[11px] leading-3 text-slate-500 dark:bg-slate-900 dark:text-slate-400">
              {weekdayNames.map((name, index) => (
                <span key={index} className="h-3">
                  {index % 2 === 0 && index < 6 ? name : ''}
                </span>
              ))}
            </div>
            {weeks.map((days, week) => (
              <div key={week} className="flex flex-col gap-0.75">
                {days.map((date) => {
                  const later = date > today
                  return (
                    <span
                      key={date}
                      onPointerEnter={later ? undefined : () => setActive(date)}
                      onPointerDown={later ? undefined : () => setActive(date)}
                      className={`block size-3 rounded-[3px] ${later ? 'bg-transparent' : SHADES[levelOf(byDate.get(date))]} ${
                        date === active ? 'ring-1 ring-slate-900 dark:ring-white' : ''
                      }`}
                    />
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[11px] text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className={`size-3 rounded-[3px] ${SHADES[1]}`} />
          {t('tracker.dashboard.untimedNote')}
        </span>
        <span className="flex items-center gap-1">
          <span className="mr-1">{t('tracker.dashboard.shorter')}</span>
          {SHADES.slice(1).map((shade) => (
            <span key={shade} className={`size-3 rounded-[3px] ${shade}`} />
          ))}
          <span className="ml-1">{t('tracker.dashboard.longer')}</span>
        </span>
      </div>
    </DashTile>
  )
}
