import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { parseDay, type DayCount } from '../../lib/stats'

type Props = {
  days: DayCount[]
}

// The numbers up the side: tidy steps from 0 to just above the busiest day, at most
// four steps. A busiest day of 3 visits gives 0, 1, 2, 3; one of 7 gives 0, 2, 4, 6, 8.
function niceTicks(busiest: number) {
  for (let size = 1; ; size *= 10) {
    for (const step of [size, size * 2, size * 5]) {
      if (busiest <= step * 4) {
        const top = Math.max(step, Math.ceil(busiest / step) * step)
        return Array.from({ length: top / step + 1 }, (_, i) => i * step)
      }
    }
  }
}

// Visits per day, one column per day. Point at a day (or focus the chart and use the
// arrow keys) to see its numbers above the chart; the table under it has all of them.
export default function DailyChart({ days }: Props) {
  const { t, i18n } = useTranslation()
  // The day being pointed at, as a position in `days`. null when there's none.
  const [active, setActive] = useState<number | null>(null)

  const ticks = niceTicks(Math.max(...days.map((day) => day.visits)))
  const top = ticks[ticks.length - 1]
  const last = days.length - 1
  const totalVisits = days.reduce((sum, day) => sum + day.visits, 0)
  const shortDate = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short' })
  const longDate = new Intl.DateTimeFormat(i18n.language, { weekday: 'short', day: 'numeric', month: 'short' })
  const activeDay = active === null ? null : days[active]

  // Arrow keys step through the days; Home and End jump to the first and the last
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const current = active ?? last
    const moves: Partial<Record<string, number>> = {
      ArrowLeft: current - 1,
      ArrowRight: current + 1,
      Home: 0,
      End: last,
    }
    const next = moves[event.key]
    if (next === undefined) {
      return
    }
    event.preventDefault() // otherwise the arrow keys would also scroll the page
    setActive(Math.min(last, Math.max(0, next)))
  }

  // A mouse leaving the chart clears the numbers. A finger lifting off doesn't, so a tap keeps them.
  function handlePointerLeave(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse') {
      setActive(null)
    }
  }

  return (
    <div>
      {/* The pointed-at day's numbers, biggest first. aria-live reads changes out loud. */}
      <p aria-live="polite" className="flex min-h-7 flex-wrap items-baseline gap-x-3 text-sm">
        {activeDay ? (
          <>
            <span className="text-lg font-semibold text-slate-900 dark:text-white">
              {t('stats.visitCount', { count: activeDay.visits })}
            </span>
            <span>{t('stats.pageViewCount', { count: activeDay.pageViews })}</span>
            <span className="text-slate-500 dark:text-slate-400">{longDate.format(parseDay(activeDay.date))}</span>
          </>
        ) : (
          <span className="text-slate-500 dark:text-slate-400">{t('stats.chartHint')}</span>
        )}
      </p>

      {/* tabIndex={0} puts the chart in the Tab order, so the arrow keys can reach it */}
      <div
        tabIndex={0}
        role="group"
        aria-label={t('stats.chartLabel', {
          from: longDate.format(parseDay(days[0].date)),
          to: longDate.format(parseDay(days[last].date)),
          total: totalVisits,
        })}
        onKeyDown={handleKeyDown}
        onFocus={() => setActive((current) => current ?? last)}
        onBlur={() => setActive(null)}
        className="relative mt-4 h-48 rounded-sm"
      >
        {/* Gridlines with their numbers, from 0 at the bottom */}
        {ticks.map((tick) => (
          <div key={tick} aria-hidden="true" className="absolute inset-x-0 h-0" style={{ bottom: `${(tick / top) * 100}%` }}>
            <span className="absolute left-0 w-6 -translate-y-1/2 text-right text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {tick}
            </span>
            <span className="absolute right-0 left-9 border-t border-slate-200 dark:border-slate-800" />
          </div>
        ))}

        {/* One column per day. The whole column reacts to the pointer, not just the bar. */}
        <div aria-hidden="true" onPointerLeave={handlePointerLeave} className="absolute inset-y-0 right-0 left-9 flex items-end">
          {days.map((day, index) => (
            <div
              key={day.date}
              onPointerEnter={() => setActive(index)}
              onPointerDown={() => setActive(index)}
              className="flex h-full flex-1 items-end justify-center"
            >
              <div
                className={`w-[70%] max-w-6 rounded-t-sm transition-colors ${index === active ? 'bg-accent-500' : 'bg-accent-600'}`}
                style={{ height: `${(day.visits / top) * 100}%` }}
              />
            </div>
          ))}
        </div>

        {totalVisits === 0 && (
          <p className="pointer-events-none absolute inset-y-0 right-0 left-9 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
            {t('stats.noVisits')}
          </p>
        )}
      </div>

      {/* The first and the last day, under the chart */}
      <div aria-hidden="true" className="mt-2 ml-9 flex justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>{shortDate.format(parseDay(days[0].date))}</span>
        <span>{shortDate.format(parseDay(days[last].date))}</span>
      </div>

      {/* The same numbers as a table: readable without pointing at anything, and by screen readers */}
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-medium text-slate-900 dark:text-white">{t('stats.showTable')}</summary>
        <table className="mt-3 w-full tabular-nums">
          <thead className="text-left text-slate-500 dark:text-slate-400">
            <tr>
              <th scope="col" className="py-1.5 font-medium">
                {t('stats.date')}
              </th>
              <th scope="col" className="py-1.5 text-right font-medium">
                {t('stats.visits')}
              </th>
              <th scope="col" className="py-1.5 text-right font-medium">
                {t('stats.pageViews')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {days.map((day) => (
              <tr key={day.date}>
                <td className="py-1.5">{longDate.format(parseDay(day.date))}</td>
                <td className="py-1.5 text-right">{day.visits}</td>
                <td className="py-1.5 text-right">{day.pageViews}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
