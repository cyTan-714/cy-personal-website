import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { addDays, daysBetween, formatDate, formatWeight, type WeightPoint } from '../../lib/tracker'

type Props = {
  entries: WeightPoint[] // oldest first
  from: string // the chart's first day, like "2026-09-11"
  to: string // its last day: today
}

// Whole-kg gridlines around the weigh-ins: at least 2 kg from bottom to top, and about five lines
function kgTicks(low: number, high: number) {
  let bottom = Math.floor(low - 0.3)
  let top = Math.ceil(high + 0.3)
  if (top - bottom < 2) {
    top += 1
    bottom -= 1
  }
  const step = Math.ceil((top - bottom) / 4)
  bottom = Math.floor(bottom / step) * step
  top = Math.ceil(top / step) * step
  const ticks: number[] = []
  for (let kg = bottom; kg <= top; kg += step) ticks.push(kg)
  return ticks
}

// Your weigh-ins as dots, with the 7-day average as a line through them. Point at the chart (or
// focus it and use the arrow keys) to read a weigh-in above it; the table under it has them all.
// The drawing stretches to any width: preserveAspectRatio="none" stretches the coordinates, and
// vector-effect="non-scaling-stroke" keeps the lines and dots their own size while it does.
export default function WeightChart({ entries, from, to }: Props) {
  const { t } = useTranslation()
  // The weigh-in being pointed at, as a position in `entries`. null when there's none.
  const [active, setActive] = useState<number | null>(null)

  if (entries.length === 0) {
    return <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{t('tracker.weight.chartEmpty')}</p>
  }

  const total = Math.max(1, daysBetween(from, to))
  const values = entries.flatMap((entry) => [entry.weightKg, entry.averageKg])
  const ticks = kgTicks(Math.min(...values), Math.max(...values))
  const bottom = ticks[0]
  const top = ticks[ticks.length - 1]
  // Positions in percent: x from the first day to the last, y from the top gridline down
  const xOf = (day: string) => Math.min(100, Math.max(0, (daysBetween(from, day) / total) * 100))
  const yOf = (kg: number) => ((top - kg) / (top - bottom)) * 100
  const points = entries.map((entry) => ({ ...entry, x: xOf(entry.date), y: yOf(entry.weightKg), averageY: yOf(entry.averageKg) }))
  const last = points.length - 1
  // A path of zero-length lines with round ends draws one dot per weigh-in
  const dots = points.map((point) => `M${point.x} ${point.y}h0`).join('')
  const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x} ${point.averageY}`).join('')
  const activePoint = active === null ? null : points[active]
  const focus = activePoint ?? points[last]

  // The first of each month on the chart, for the labels under it
  const months = Array.from({ length: total + 1 }, (_, index) => addDays(from, index))
    .filter((day) => day.endsWith('-01'))
    .map((day) => ({ day, x: xOf(day), label: formatDate(day, { month: 'short' }) }))

  // The weigh-in nearest to where the pointer is, left to right
  function pointAt(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const share = ((event.clientX - box.left) / box.width) * 100
    setActive(points.reduce((best, point, index) => (Math.abs(point.x - share) < Math.abs(points[best].x - share) ? index : best), 0))
  }

  // A mouse leaving the chart clears the reading. A finger lifting off doesn't, so a tap keeps it.
  function handlePointerLeave(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse') setActive(null)
  }

  // Arrow keys step through the weigh-ins; Home and End jump to the first and the last
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const current = active ?? last
    const moves: Partial<Record<string, number>> = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: last }
    const next = moves[event.key]
    if (next === undefined) return
    event.preventDefault() // otherwise the arrow keys would also scroll the page
    setActive(Math.min(last, Math.max(0, next)))
  }

  return (
    <div>
      {/* The pointed-at weigh-in. aria-live reads it out as it changes. */}
      <p aria-live="polite" className="mt-3 flex min-h-6 flex-wrap items-baseline gap-x-3 text-sm">
        {activePoint ? (
          <>
            <span className="text-base font-semibold text-slate-900 dark:text-white">
              {t('tracker.weight.pointValue', { weight: formatWeight(activePoint.weightKg) })}
            </span>
            <span>{t('tracker.weight.pointAverage', { weight: formatWeight(activePoint.averageKg) })}</span>
            <span className="text-slate-500 dark:text-slate-400">{formatDate(activePoint.date)}</span>
          </>
        ) : (
          <span className="text-slate-500 dark:text-slate-400">{t('tracker.weight.chartHint')}</span>
        )}
      </p>

      <div className="relative mt-4 h-40">
        {/* Gridlines with their kg */}
        {ticks.map((tick) => (
          <div key={tick} aria-hidden="true" className="absolute inset-x-0 h-0" style={{ top: `${yOf(tick)}%` }}>
            <span className="absolute left-0 w-7 -translate-y-1/2 text-right text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {tick}
            </span>
            <span className="absolute right-0 left-9 border-t border-slate-200 dark:border-slate-800" />
          </div>
        ))}

        {/* tabIndex={0} puts the chart in the Tab order, so the arrow keys can reach it */}
        <div
          tabIndex={0}
          role="group"
          aria-label={t('tracker.weight.chartLabel', { from: formatDate(from), to: formatDate(to) })}
          onKeyDown={handleKeyDown}
          onFocus={() => setActive((current) => current ?? last)}
          onBlur={() => setActive(null)}
          onPointerMove={pointAt}
          onPointerDown={pointAt}
          onPointerLeave={handlePointerLeave}
          className="absolute inset-y-0 right-0 left-9 touch-pan-y rounded-sm"
        >
          <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="size-full overflow-visible">
            {activePoint && (
              <path
                d={`M${activePoint.x} 0V100`}
                className="stroke-slate-300 dark:stroke-slate-600"
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
              />
            )}
            <path
              d={dots}
              fill="none"
              className="stroke-slate-400/60 dark:stroke-slate-500/70"
              strokeWidth={5}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={line}
              fill="none"
              className="stroke-accent-600 dark:stroke-accent-400"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            {/* The latest average, or the pointed-at one, as a bigger dot with a ring around it */}
            <path
              d={`M${focus.x} ${focus.averageY}h0`}
              className="stroke-white dark:stroke-slate-900"
              strokeWidth={12}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={`M${focus.x} ${focus.averageY}h0`}
              className="stroke-accent-600 dark:stroke-accent-400"
              strokeWidth={8}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            {activePoint && (
              <path
                d={`M${activePoint.x} ${activePoint.y}h0`}
                className="stroke-slate-700 dark:stroke-slate-200"
                strokeWidth={7}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>
        </div>
      </div>

      {/* The months under the chart */}
      <div aria-hidden="true" className="relative mt-2 ml-9 h-4 text-xs text-slate-500 dark:text-slate-400">
        {months.map((month) => (
          <span key={month.day} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${month.x}%` }}>
            {month.label}
          </span>
        ))}
      </div>

      {/* The same weigh-ins as a table, newest first: readable without pointing, and by screen readers */}
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-medium text-slate-900 dark:text-white">{t('stats.showTable')}</summary>
        <table className="mt-3 w-full tabular-nums">
          <thead className="text-left text-slate-500 dark:text-slate-400">
            <tr>
              <th scope="col" className="py-1.5 font-medium">
                {t('stats.date')}
              </th>
              <th scope="col" className="py-1.5 text-right font-medium">
                {t('tracker.weight.weightColumn')}
              </th>
              <th scope="col" className="py-1.5 text-right font-medium">
                {t('tracker.weight.averageColumn')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {[...entries].reverse().map((entry) => (
              <tr key={entry.date}>
                <td className="py-1.5">{formatDate(entry.date)}</td>
                <td className="py-1.5 text-right">{t('tracker.weight.pointValue', { weight: formatWeight(entry.weightKg) })}</td>
                <td className="py-1.5 text-right">{t('tracker.weight.pointValue', { weight: formatWeight(entry.averageKg) })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
