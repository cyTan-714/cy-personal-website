import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { YardOpen } from '../../hooks/useYardPanel'
import { canStepReps, canStepWeight, gainOnLastTime, laterSetText, nextSetIndex, setText, shortSets, stepReps, stepWeight, wouldBeRecord } from '../../lib/liveLog'
import { isValidReps, isValidWeight, recordSetIndex, toNumber, type PendingExercise, type PendingSet } from '../../lib/pendingSession'
import { describeExercise, formatDay, formatKg } from '../../lib/tracker'
import YardName from './YardName'
import YardNumber from './YardNumber'
import YardTick from './YardTick'

type Props = {
  exercise: PendingExercise
  nextName: string | null // the exercise to go to once this one's done, or null when it's the last
  focusOnOpen: boolean
  open: YardOpen
  onOpen: (change: Partial<YardOpen>) => void
  // setDoneAt is when a set was just ticked off (in milliseconds), so the rest countdown can start
  onChange: (exercise: PendingExercise, setDoneAt?: number) => void
  onNext: () => void
  onFinish: () => void
  children?: ReactNode // under Done: the note, and on computers the small buttons
}

// The exercise you're on, on the yard's big board, one set at a time: a tile for every set, the kg and reps of the one
// you're on, and a big Done. Tapping a done set's tile lets you change it. LogLive gives each exercise its own key.
export default function YardSets({ exercise, nextName, focusOnOpen, open, onOpen, onChange, onNext, onFinish, children }: Props) {
  const { t } = useTranslation()
  const id = useId()
  const row = useRef<HTMLOListElement>(null)

  const record = recordSetIndex('live', exercise)
  const upNext = nextSetIndex(exercise)
  // The tapped set only counts while it's still ticked off
  const changing = open.changing !== null && exercise.sets[open.changing]?.done ? open.changing : null
  const current = changing ?? (upNext === -1 ? null : upNext)
  const set = current === null ? null : exercise.sets[current]
  const total = exercise.sets.length

  // With more sets than fit in the row, the one you're on slides into the middle
  useEffect(() => {
    const list = row.current
    const tile = list?.children[current ?? total - 1] as HTMLElement | undefined
    if (list && tile) list.scrollTo({ left: tile.offsetLeft - (list.clientWidth - tile.offsetWidth) / 2, behavior: 'smooth' })
  }, [current, total])

  function changeSet(index: number, change: Partial<PendingSet>, setDoneAt?: number) {
    onChange({ ...exercise, sets: exercise.sets.map((item, position) => (position === index ? { ...item, ...change } : item)) }, setDoneAt)
  }

  const short = ({ weight, reps }: PendingSet) =>
    reps.trim() === '' ? '–' : t('tracker.log.setShort', { weight: formatKg(toNumber(weight) || 0), reps: reps.trim() })

  function gainText(item: PendingSet, index: number, long: boolean) {
    const gain = gainOnLastTime(item, exercise.lastTime[index])
    if (gain === null) return null
    if ('kg' in gain) return t(long ? 'tracker.log.gainKg' : 'tracker.log.gainKgShort', { value: formatKg(gain.kg) })
    return t(long ? 'tracker.log.gainReps' : 'tracker.log.gainRepsShort', { count: gain.reps })
  }

  const best = exercise.best && t('tracker.log.best', { weight: formatKg(exercise.best.weightKg), reps: exercise.best.reps })
  const beatsBest = current !== null && changing === null && wouldBeRecord('live', exercise, current)
  const detail = beatsBest ? (
    <b className="yard-gold">{t('tracker.log.willBeRecord')}</b>
  ) : (
    [describeExercise(t, exercise), best].filter(Boolean).join(' · ')
  )

  return (
    <section aria-labelledby={id} className="cream yard-board">
      <YardName id={id} exercise={exercise} focusOnOpen={focusOnOpen} detail={detail}>
        {exercise.lastTime.length > 0 ? (
          <p className="yard-pill">
            {exercise.lastDoneAt
              ? t('tracker.log.lastTimeOn', { date: formatDay(exercise.lastDoneAt), sets: shortSets(exercise.lastTime) })
              : t('tracker.log.lastTimeSet', { value: shortSets(exercise.lastTime) })}
          </p>
        ) : (
          exercise.hasHistory && <p className="yard-pill">{t('tracker.log.firstTime')}</p>
        )}
      </YardName>

      <ol ref={row} className="yard-sets">
        {exercise.sets.map((item, index) => {
          const number = t('tracker.log.setNumber', { number: index + 1 })
          if (item.done) {
            const gain = gainText(item, index, true)
            const label = [t('tracker.log.changeSetLabel', { number: index + 1, set: setText(t, item) }), gain, index === record && t('tracker.log.record')]
            return (
              <li key={index}>
                <button
                  type="button"
                  aria-pressed={index === changing}
                  aria-label={label.filter(Boolean).join(' ')}
                  onClick={() => onOpen({ changing: index === changing ? null : index, panel: null })}
                >
                  <YardTick />
                  <span>
                    <b>{short(item)}</b>
                    <small data-gold={index === record || undefined}>{index === record ? t('tracker.log.recordShort') : (gainText(item, index, false) ?? number)}</small>
                  </span>
                </button>
              </li>
            )
          }
          if (index === upNext) {
            return (
              <li key={index} aria-current={changing === null ? 'step' : undefined} data-next>
                <span>
                  <b>{t('tracker.log.setOf', { number: index + 1, total })}</b>
                </span>
              </li>
            )
          }
          // Sets still to come show what they'll start at, paler: they open one at a time as you go
          return (
            <li key={index} data-later>
              <span aria-hidden="true">
                <b>{short(item)}</b>
                <small>{number}</small>
              </span>
              <span className="sr-only">{t('tracker.log.laterSetLabel', { number: index + 1, set: laterSetText(t, item) })}</span>
            </li>
          )
        })}
      </ol>

      {set && current !== null ? (
        <>
          <div className="yard-numbers">
            <YardNumber
              id={`${id}-kg`}
              label={t('tracker.log.kg')}
              fieldLabel={t('tracker.log.setWeight', { number: current + 1 })}
              value={set.weight}
              inputMode="decimal"
              invalid={!isValidWeight(set.weight)}
              downLabel={t('tracker.log.kgLess', { value: formatKg(exercise.weightStep) })}
              upLabel={t('tracker.log.kgMore', { value: formatKg(exercise.weightStep) })}
              canDown={canStepWeight(set.weight, -1)}
              canUp={canStepWeight(set.weight, 1)}
              onStep={(direction) => changeSet(current, { weight: stepWeight(set.weight, exercise.weightStep, direction) })}
              onType={(weight) => changeSet(current, { weight })}
            />
            <YardNumber
              id={`${id}-reps`}
              label={t('tracker.log.reps')}
              fieldLabel={t('tracker.log.setReps', { number: current + 1 })}
              value={set.reps}
              inputMode="numeric"
              invalid={!isValidReps(set.reps)}
              downLabel={t('tracker.log.repFewer')}
              upLabel={t('tracker.log.repMore')}
              canDown={canStepReps(set.reps, -1)}
              canUp={canStepReps(set.reps, 1)}
              onStep={(direction) => changeSet(current, { reps: stepReps(set.reps, direction) })}
              onType={(reps) => changeSet(current, { reps })}
            />
          </div>
          {changing === null ? (
            <button
              type="button"
              disabled={!isValidWeight(set.weight) || !isValidReps(set.reps)}
              onClick={() => changeSet(current, { done: true }, Date.now())}
              className="yard-done"
            >
              {t('tracker.log.doneSet')}
            </button>
          ) : (
            <div className="yard-changing">
              <button
                type="button"
                onClick={() => {
                  onOpen({ changing: null })
                  changeSet(current, { done: false })
                }}
                className="clay-button"
              >
                {t('tracker.log.untick')}
              </button>
              <button type="button" onClick={() => onOpen({ changing: null })} className="yard-done" data-dark>
                {t('tracker.log.doneChanging')}
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="yard-alldone">
          {total > 0 && (
            <p>
              <YardTick />
              {t('tracker.log.allSetsDone', { count: total })}
            </p>
          )}
          <button type="button" onClick={nextName ? onNext : onFinish} className="yard-done" data-words>
            <span>{nextName ? t('tracker.log.nextNamed', { name: nextName }) : t('tracker.log.finish')}</span>
          </button>
        </div>
      )}
      {children}
    </section>
  )
}
