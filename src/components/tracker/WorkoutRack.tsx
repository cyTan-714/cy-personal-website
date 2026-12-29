import { useRef, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { isWorkoutCover } from '../../lib/workoutCovers'
import type { WorkoutListItem } from '../../lib/tracker'

type Props = {
  workouts: { workout: WorkoutListItem; colour: number }[] // colour: its place in your whole list, so a filter doesn't repaint it
  startingId: number | null // the workout being started; the other Start buttons wait for it
  onOpen: (workout: WorkoutListItem) => void
  onStart: (workout: WorkoutListItem) => void
}

const COLOURS = ['orange', 'blue', 'yellow', 'green', 'purple', 'teal', 'pink', 'sky']
const ACROSS = 4 // kettlebells on a shelf of the computers' rack, which has two shelves
const ON_RACK = ACROSS * 2

// Your workouts as kettlebells on the rack in Pip's gym (Part 152). They never get smaller: phones have two on a shelf and a
// shelf more for every two workouts, and from 640px up the rack holds eight and slides on to the next eight, by swiping,
// with the arrows or with the dots. Tapping a kettlebell opens its sheet, and its round button starts it.
export default function WorkoutRack({ workouts, startingId, onOpen, onStart }: Props) {
  const { t } = useTranslation()
  const shelves = useRef<HTMLUListElement>(null)
  const [rack, setRack] = useState(0)
  const racks = Math.ceil(workouts.length / ON_RACK)
  const now = Math.min(rack, racks - 1)

  function slideTo(next: number) {
    const list = shelves.current
    if (!list) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    list.scrollTo({ left: next * list.clientWidth, behavior: still ? 'instant' : 'smooth' })
  }

  return (
    <>
      <ul
        ref={shelves}
        className="bells"
        style={{ '--columns': racks * ACROSS } as CSSProperties}
        onScroll={(event) => setRack(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))}
      >
        {workouts.map(({ workout, colour }, index) => {
          const onRack = index % ON_RACK
          const column = Math.floor(index / ON_RACK) * ACROSS + (onRack % ACROSS) + 1
          const starting = startingId === workout.id
          return (
            <li
              key={workout.id}
              className="bell"
              data-first={onRack % ACROSS === 0 || undefined}
              style={
                {
                  '--bell': `url('/images/island/v1/bell-${COLOURS[colour % COLOURS.length]}.webp')`,
                  '--column': column,
                  '--row': onRack < ACROSS ? 1 : 2,
                } as CSSProperties
              }
            >
              <button type="button" onClick={() => onOpen(workout)} className="bell-face" data-long={workout.name.length > 11 || undefined}>
                <b>{workout.name}</b>
                <small>{t('tracker.workouts.exerciseCount', { count: workout.exerciseNames.length })}</small>
                {isWorkoutCover(workout.cover) ? (
                  <img src={`/images/island/v1/muscle-${workout.cover}.webp`} alt="" draggable={false} decoding="async" />
                ) : (
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                    <path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" />
                  </svg>
                )}
              </button>
              <button
                type="button"
                aria-label={t('tracker.workouts.startLabel', { name: workout.name })}
                aria-busy={starting}
                disabled={startingId !== null}
                onClick={() => onStart(workout)}
                className="bell-start"
              >
                {starting ? (
                  <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
                  </svg>
                )}
              </button>
            </li>
          )
        })}
        {/* phones always have two shelves, even with a workout or two */}
        {Array.from({ length: Math.max(0, 3 - workouts.length) }, (_, index) => (
          <li key={`room-${index}`} aria-hidden="true" className="bell bell-room" />
        ))}
      </ul>
      {racks > 1 && (
        <div className="bells-more">
          <button type="button" aria-label={t('tracker.workouts.rackBefore')} disabled={now === 0} onClick={() => slideTo(now - 1)}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 6-6 6 6 6" />
            </svg>
          </button>
          <div>
            {Array.from({ length: racks }, (_, index) => (
              <button
                key={index}
                type="button"
                aria-label={t('tracker.workouts.rack', { number: index + 1, count: racks })}
                aria-current={index === now || undefined}
                onClick={() => slideTo(index)}
              />
            ))}
          </div>
          <button type="button" aria-label={t('tracker.workouts.rackAfter')} disabled={now === racks - 1} onClick={() => slideTo(now + 1)}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 6 6 6-6 6" />
            </svg>
          </button>
        </div>
      )}
    </>
  )
}
