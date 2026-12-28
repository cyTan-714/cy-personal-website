import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { addDays, daysBetween, formatDate, formatWeight, type WeightPoint } from '../../lib/tracker'
import { place, type WeighScene } from '../../lib/weighScene'

type Props = {
  entries: WeightPoint[] // oldest first
  from: string // the chart's first day, like "2026-09-11"
  to: string // its last day: today
  scene: WeighScene
}

// How far apart the gridlines may be, in kg
const STEPS = [1, 2, 5, 10, 20, 50, 100]

// Whole-kg gridlines around the weigh-ins: at least 2 kg from bottom to top, and about five lines
function kgTicks(low: number, high: number) {
  let bottom = Math.floor(low - 0.3)
  let top = Math.ceil(high + 0.3)
  if (top - bottom < 2) {
    top += 1
    bottom -= 1
  }
  const step = STEPS.find((kg) => kg * 4 >= top - bottom) ?? 100
  bottom = Math.floor(bottom / step) * step
  top = Math.ceil(top / step) * step
  const ticks: number[] = []
  for (let kg = bottom; kg <= top; kg += step) ticks.push(kg)
  return ticks
}

// The painted backpack stands over the board's lower right corner, so no month is written past this share of the chart.
// One that starts later stands here instead, unless it's too close to the month before it.
const MONTHS_END = 73

// The last 12 weeks on the painted board: your weigh-ins as dots, with the 7-day average as a line through them.
// Point at the chart (or focus it and use the arrow keys) to read a weigh-in in place of the title; the table under
// the picture has them all. preserveAspectRatio="none" stretches the drawing's coordinates to the board, and
// vector-effect="non-scaling-stroke" keeps the lines and dots their own size while it does.
export default function ChartBoard({ entries, from, to, scene }: Props) {
  const { t } = useTranslation()
  // The weigh-in being pointed at, as a position in `entries`. null when there's none.
  const [active, setActive] = useState<number | null>(null)

  if (entries.length === 0) {
    return (
      <>
        <h2 className="weigh-chart-title" style={place(scene.chartTitle)}>
          {t('tracker.weight.chartTitle')}
        </h2>
        <p className="weigh-chart-empty" style={place(scene.chart)}>
          {t('tracker.weight.chartEmpty')}
        </p>
      </>
    )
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
    .map((month) => ({ ...month, x: Math.min(month.x, MONTHS_END) }))
    .filter((month, index, all) => index === 0 || month.x - all[index - 1].x > 10)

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
    <>
      <h2 className={activePoint ? 'sr-only' : 'weigh-chart-title'} style={activePoint ? undefined : place(scene.chartTitle)}>
        {t('tracker.weight.chartTitle')}
      </h2>
      {/* The pointed-at weigh-in. aria-live reads it out as it changes. */}
      <p aria-live="polite" className="weigh-chart-reading" style={place(scene.chartTitle)}>
        {activePoint && (
          <>
            <b>{t('tracker.weight.pointValue', { weight: formatWeight(activePoint.weightKg) })}</b>
            <span>
              {formatDate(activePoint.date)}
              <br />
              {t('tracker.weight.pointAverage', { weight: formatWeight(activePoint.averageKg) })}
            </span>
          </>
        )}
      </p>

      <div className="weigh-chart" style={place(scene.chart)}>
        {/* Gridlines with their kg, and the months under them */}
        {ticks.map((tick) => (
          <span key={tick} aria-hidden="true" className="weigh-chart-kg" style={{ top: `${yOf(tick)}%` }}>
            <b>{tick}</b>
          </span>
        ))}
        {months.map((month) => (
          <span key={month.day} aria-hidden="true" className="weigh-chart-month" style={{ left: `${month.x}%` }}>
            {month.label}
          </span>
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
          className="absolute inset-0 touch-pan-y rounded-sm"
        >
          <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="weigh-chart-lines">
            {activePoint && <path d={`M${activePoint.x} 0V100`} className="weigh-line-day" />}
            <path d={dots} className="weigh-line-dots" />
            <path d={line} className="weigh-line" />
            {/* The latest average, or the pointed-at one, as a bigger dot with a white ring around it */}
            <path d={`M${focus.x} ${focus.averageY}h0`} className="weigh-line-ring" />
            <path d={`M${focus.x} ${focus.averageY}h0`} className="weigh-line-end" />
            {activePoint && <path d={`M${activePoint.x} ${activePoint.y}h0`} className="weigh-line-point" />}
          </svg>
        </div>
      </div>
    </>
  )
}
