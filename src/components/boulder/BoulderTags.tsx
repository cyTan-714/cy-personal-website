import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { PendingClimb } from '../../lib/pendingSession'
import { formatTime, gradeLabel, type GradeSystem } from '../../lib/tracker'
import { holdSwatch } from '../tracker/holdColours'

type Props = {
  climbs: PendingClimb[] // in the order you logged them
  system: GradeSystem
  empty: string // what the one tag says while there are none
  onOpen: (id: string) => void
}

const Arrow = ({ left = false }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
    <path d={left ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'} />
  </svg>
)

// Every problem of the session as a wooden tag, newest first; tapping one changes or removes it. The row slides sideways,
// and on computers it has arrows when there are more than fit, so the tags never get smaller.
export default function BoulderTags({ climbs, system, empty, onOpen }: Props) {
  const { t } = useTranslation()
  const row = useRef<HTMLUListElement>(null)
  const [more, setMore] = useState({ before: false, after: false })

  // Which ends have more tags: looked at again when the row slides or changes size
  useEffect(() => {
    const list = row.current
    if (!list) return
    const look = () => {
      const before = list.scrollLeft > 4
      const after = list.scrollLeft + list.clientWidth < list.scrollWidth - 4
      setMore((was) => (was.before === before && was.after === after ? was : { before, after }))
    }
    const sizes = new ResizeObserver(look)
    sizes.observe(list)
    list.addEventListener('scroll', look, { passive: true })
    return () => {
      sizes.disconnect()
      list.removeEventListener('scroll', look)
    }
  }, [climbs.length])

  // A new one comes in at the start of the row, so that's where it goes back to
  useEffect(() => {
    row.current?.scrollTo({ left: 0, behavior: 'smooth' })
  }, [climbs.length])

  const slide = (direction: 1 | -1) => row.current?.scrollBy({ left: direction * row.current.clientWidth * 0.8, behavior: 'smooth' })

  // "Flash", "Sent in 3 attempts" or "Not yet · 4 attempts"
  function outcome(climb: PendingClimb) {
    if (climb.sent && climb.attempts === 1) return t('tracker.bouldering.flash')
    return t(climb.sent ? 'tracker.bouldering.sentIn' : 'tracker.bouldering.notYet', { count: climb.attempts })
  }

  if (climbs.length === 0) {
    return (
      <div className="boulder-tags">
        <p className="boulder-tag">{empty}</p>
      </div>
    )
  }

  return (
    <section
      aria-label={t('tracker.bouldering.problemsNewestFirst', { count: climbs.length })}
      className="boulder-tags"
      data-before={more.before || undefined}
      data-after={more.after || undefined}
    >
      {/* The keyboard goes from tag to tag, so the arrows are for the mouse only */}
      <button type="button" tabIndex={-1} aria-hidden="true" disabled={!more.before} onClick={() => slide(-1)} className="boulder-arrow">
        <Arrow left />
      </button>
      <ul ref={row}>
        {[...climbs].reverse().map((climb) => (
          <li key={climb.id}>
            <button type="button" onClick={() => onOpen(climb.id)} className="boulder-tag">
              <i aria-hidden="true" className={climb.holdColour ? holdSwatch[climb.holdColour] : undefined} />
              <span>
                <span className="sr-only">
                  {gradeLabel(t, system, climb.grade)}
                  {climb.holdColour ? `, ${t('tracker.bouldering.holds', { colour: t(`tracker.holdColours.${climb.holdColour}`) })}` : ''}:{' '}
                </span>
                <b aria-hidden="true">{climb.grade}</b>
                {climb.loggedAt && <time dateTime={climb.loggedAt}>{formatTime(climb.loggedAt)}</time>}
                <small>{outcome(climb)}</small>
                {climb.note && <em>{climb.note}</em>}
                <span className="sr-only"> {t('tracker.bouldering.tapToChangeProblem')}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" tabIndex={-1} aria-hidden="true" disabled={!more.after} onClick={() => slide(1)} className="boulder-arrow">
        <Arrow />
      </button>
    </section>
  )
}
