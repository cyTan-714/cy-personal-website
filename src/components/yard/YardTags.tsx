import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { exerciseName } from '../../lib/builtInNames'
import { allSetsDone, doneCount, exerciseSummary } from '../../lib/liveLog'
import { recordSetIndex, type PendingExercise, type PendingSession } from '../../lib/pendingSession'
import YardTick from './YardTick'

type Props = {
  exercises: PendingExercise[]
  mode: PendingSession['mode']
  openIndex: number
  onOpen: (index: number) => void
  addLabel: string | null // the last tag's text ("Add an exercise"), or null for no last tag
  onAdd: () => void
}

const Arrow = ({ left = false }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
    <path d={left ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'} />
  </svg>
)

// The session's exercises as a row of tags, to jump between: orange round the one you're on, a tick once it's done. The
// row slides sideways, and on computers it has arrows when there are more than fit, so the tags never get smaller.
export default function YardTags({ exercises, mode, openIndex, onOpen, addLabel, onAdd }: Props) {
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
  }, [exercises.length])

  // The one you're on slides into view
  useEffect(() => {
    const list = row.current
    const tag = list?.children[openIndex] as HTMLElement | undefined
    if (list && tag) list.scrollTo({ left: tag.offsetLeft - (list.clientWidth - tag.offsetWidth) / 2, behavior: 'smooth' })
  }, [openIndex, exercises.length])

  const slide = (direction: 1 | -1) => row.current?.scrollBy({ left: direction * row.current.clientWidth * 0.8, behavior: 'smooth' })

  return (
    <nav aria-label={t('tracker.log.exercises')} className="yard-tags" data-before={more.before || undefined} data-after={more.after || undefined}>
      {/* The keyboard goes from tag to tag, so the arrows are for the mouse only */}
      <button type="button" tabIndex={-1} aria-hidden="true" disabled={!more.before} onClick={() => slide(-1)} className="yard-arrow">
        <Arrow left />
      </button>
      <ul ref={row}>
        {exercises.map((exercise, index) => {
          const live = mode === 'live'
          const done = live && allSetsDone(exercise)
          const record = live && recordSetIndex(mode, exercise) !== -1
          return (
            <li key={exercise.exerciseId}>
              <button type="button" aria-current={index === openIndex ? 'true' : undefined} onClick={() => onOpen(index)} className="yard-tag">
                {done && <YardTick />}
                <span>
                  <b>{exerciseName(exercise.exerciseId, exercise.name)}</b>
                  <small aria-hidden="true">
                    {live
                      ? t('tracker.log.setsOf', { done: doneCount(exercise), count: exercise.sets.length })
                      : t('tracker.log.setCount', { count: exercise.sets.length })}
                    {record && <em>{t('tracker.log.recordShort')}</em>}
                  </small>
                  <span className="sr-only">
                    {' '}
                    {done && t('tracker.log.exerciseDone')} {exerciseSummary(t, mode, exercise)} {record && t('tracker.log.record')}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
        {addLabel !== null && (
          <li>
            <button type="button" onClick={onAdd} className="yard-tag" data-add>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round">
                <path d="M5 12h14M12 5v14" />
              </svg>
              <span>
                <b>{addLabel}</b>
              </span>
            </button>
          </li>
        )}
      </ul>
      <button type="button" tabIndex={-1} aria-hidden="true" disabled={!more.after} onClick={() => slide(1)} className="yard-arrow">
        <Arrow />
      </button>
    </nav>
  )
}
