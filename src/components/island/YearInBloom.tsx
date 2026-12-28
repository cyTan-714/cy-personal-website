import { useState, type CSSProperties, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { activityYear, dayLevel, describeDay, WEEKS, type DayLevel } from '../../lib/activityYear'
import type { Dashboard } from '../../lib/tracker'

type Props = {
  activity: Dashboard['activity']
  today: string // today in Malaysia, like "2026-12-28"
  beds?: 1 | 2 // the whole year in one row, or half a year in each of two, for phones
}

const CELL = 20 // a day's square in the drawing

// Two months share a colour, so the garden changes through the year
const PETALS = ['#f2668f', '#ff962b', '#9a78f0', '#ee5a1a', '#e9ab00', '#3f9be4']
const petalsOf = (date: string) => PETALS[Math.floor((Number(date.slice(5, 7)) - 1) / 2)]

// How far the petals of a small, a middle and a big flower are from its middle
const FLOWERS = [4, 5, 6.1]

// The year on the garden stall (Part 141): what ActivityGrid shows as dots grows here. A day you trained is a plant,
// from a sprout for a short session to a big flower for a long one, a rest day is a bit of soil, and a day without a
// length is a closed bud. Point at a day to read it, in place of the legend.
export default function YearInBloom({ activity, today, beds = 1 }: Props) {
  const { t } = useTranslation()
  const [active, setActive] = useState<string | null>(null)
  const { byDate, weeks, monthLabels, weekdayNames } = activityYear(activity)
  const empty = activity.sessions === 0
  const across = WEEKS / beds // weeks in a bed

  // One listener for the whole drawing instead of 364: which square is the pointer over?
  function point(event: PointerEvent<SVGSVGElement>, from: number) {
    const box = event.currentTarget.getBoundingClientRect()
    const week = from + Math.floor(((event.clientX - box.left) / box.width) * across)
    const date = weeks[week]?.[Math.floor(((event.clientY - box.top) / box.height) * 7)]
    setActive(date && date <= today ? date : null)
  }

  // A mouse leaving clears the reading. A finger lifting off doesn't, so a tap keeps it.
  function leave(event: PointerEvent) {
    if (event.pointerType === 'mouse') setActive(null)
  }

  return (
    <section aria-labelledby="garden-year" className="stall-panel stall-year">
      <div className="stall-head">
        <h2 id="garden-year">{t('tracker.island.garden.year')}</h2>
        {!active && !empty && <Legend />}
        <p aria-live="polite" className="stall-reading">
          {active ? describeDay(t, active, byDate.get(active)) : empty ? t('tracker.island.garden.empty') : ''}
        </p>
        <p className="stall-count">
          <b>{t('tracker.dashboard.sessionCount', { count: activity.sessions })}</b> {t('tracker.dashboard.inLastYear')}
        </p>
      </div>
      {Array.from({ length: beds }, (_, bed) => bed * across).map((from) => (
        <div key={from} className="stall-weeks">
          <div aria-hidden="true" className="stall-months">
            {monthLabels
              .filter(({ week }) => week >= from && week < from + across)
              .map(({ week, label }) => (
                <span key={week} style={{ left: `${((week - from) / across) * 100}%` }}>
                  {label}
                </span>
              ))}
          </div>
          <div aria-hidden="true" className="stall-weekdays">
            {weekdayNames.map((name, index) => (
              <span key={index}>{index % 2 === 0 && index < 6 ? name : ''}</span>
            ))}
          </div>
          <svg
            role="img"
            aria-hidden={from > 0}
            aria-label={t('tracker.island.garden.yearLabel', { count: activity.sessions })}
            viewBox={`0 0 ${across * CELL} ${7 * CELL}`}
            onPointerMove={(event) => point(event, from)}
            onPointerDown={(event) => point(event, from)}
            onPointerLeave={leave}
          >
            {from === 0 && <Plants />}
            {weeks.slice(from, from + across).map((days, week) =>
              days.map((date, day) => {
                if (date > today) return null
                const level = dayLevel(byDate.get(date))
                const x = week * CELL
                const y = day * CELL
                return (
                  <g key={date}>
                    {date === today && <circle cx={x + CELL / 2} cy={y + CELL / 2} r={CELL / 2 + 0.5} className="stall-today" />}
                    {date === active && <circle cx={x + CELL / 2} cy={y + CELL / 2} r={CELL / 2 + 1} className="stall-active" />}
                    {level === 0 ? (
                      <circle cx={x + CELL / 2} cy={y + CELL / 2} r={2.9} className="stall-soil" />
                    ) : (
                      <use href={plant(level)} x={x} y={y} width={CELL} height={CELL} className="stall-plant" style={{ color: petalsOf(date), '--week': from + week } as CSSProperties} />
                    )}
                  </g>
                )
              }),
            )}
          </svg>
        </div>
      ))}
    </section>
  )
}

const plant = (level: DayLevel) => `#plant-${level === 'unknown' ? 'bud' : level}`

// The plants, each drawn once and used for every day like it. Petals take the text colour, which each day sets.
function Plants() {
  return (
    <defs>
      <symbol id="plant-1" viewBox="-10 -10 20 20">
        <path d="M0 7.5C-1-1-8-3.5-9-1.5c0 5 5 7.5 9 9C1-1 8-3.5 9-1.5c0 5-5 7.5-9 9z" fill="#5f9f1c" />
      </symbol>
      {FLOWERS.map((far, index) => (
        <symbol key={far} id={`plant-${index + 2}`} viewBox="-10 -10 20 20" overflow="visible">
          {[0, 1, 2, 3, 4].map((petal) => (
            <circle key={petal} cx={Math.sin(petal * 1.2566) * far} cy={-Math.cos(petal * 1.2566) * far} r={far * 0.66} fill="currentColor" />
          ))}
          <circle r={far * 0.52} fill="#fff3bf" />
        </symbol>
      ))}
      <symbol id="plant-bud" viewBox="-10 -10 20 20">
        <path d="M0-8c4 3 5 6 4 10h-8c-1-4 0-7 4-10z" fill="currentColor" />
        <path d="M0 8c-5 0-6-4-5.5-8C-3 0-1 2 0 4 1 2 3 0 5.5 0 6 4 5 8 0 8z" fill="#5f9f1c" />
      </symbol>
    </defs>
  )
}

// "Shorter", the four plants from small to big, "Longer session"
function Legend() {
  const { t } = useTranslation()
  return (
    <p aria-hidden="true" className="stall-legend">
      {t('tracker.dashboard.shorter')}
      {[1, 2, 3, 4].map((level) => (
        <svg key={level} viewBox="0 0 20 20" style={{ color: PETALS[1] }}>
          <use href={plant(level)} width="20" height="20" />
        </svg>
      ))}
      {t('tracker.dashboard.longer')}
    </p>
  )
}
