import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { counts, isValidReps, isValidWeight, type PendingExercise, type PendingSet } from '../../lib/pendingSession'
import YardName from './YardName'
import YardTick from './YardTick'

type Props = {
  exercise: PendingExercise
  focusOnOpen: boolean
  filledFrom: string | null // where the sets came from: "Filled in from last time, 27 Dec…"
  action: string // the big button: the next exercise, or Review after the last one
  onChange: (exercise: PendingExercise) => void
  onAction: () => void
  children?: ReactNode // the note, and on computers the small buttons
}

// The exercise that's open in a session you're adding afterwards: its sets as kg × reps fields, already filled in from
// last time, so you only change what was different. Every set you fill in is saved.
export default function YardTable({ exercise, focusOnOpen, filledFrom, action, onChange, onAction, children }: Props) {
  const { t } = useTranslation()
  const id = useId()

  function changeSet(index: number, change: Partial<PendingSet>) {
    onChange({ ...exercise, sets: exercise.sets.map((set, position) => (position === index ? { ...set, ...change } : set)) })
  }

  return (
    <section aria-labelledby={id} className="cream yard-board">
      <YardName id={id} exercise={exercise} focusOnOpen={focusOnOpen} detail={filledFrom} />
      {/* Column names for sighted users; each field has its own label for screen readers */}
      <div aria-hidden="true" className="yard-row yard-heads">
        <span>{t('tracker.log.set')}</span>
        <span>{t('tracker.log.kg')}</span>
        <span />
        <span>{t('tracker.log.reps')}</span>
        <span />
      </div>
      <ol>
        {exercise.sets.map((set, index) => {
          // A set that's filled in must be filled in properly; the wrong field gets a red ring
          const filled = counts('past', set)
          return (
            <li key={index} className="yard-row">
              <b>{index + 1}</b>
              <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                aria-label={t('tracker.log.setWeight', { number: index + 1 })}
                aria-invalid={filled && !isValidWeight(set.weight)}
                value={set.weight}
                placeholder="0"
                onChange={(event) => changeSet(index, { weight: event.target.value })}
              />
              <span aria-hidden="true">×</span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                aria-label={t('tracker.log.setReps', { number: index + 1 })}
                aria-invalid={filled && !isValidReps(set.reps)}
                value={set.reps}
                placeholder="0"
                onChange={(event) => changeSet(index, { reps: event.target.value })}
              />
              {filled && isValidWeight(set.weight) && isValidReps(set.reps) ? <YardTick /> : <i aria-hidden="true" className="yard-untick" />}
            </li>
          )
        })}
      </ol>
      <p className="yard-hint">{t('tracker.log.pastHint')}</p>
      <button type="button" onClick={onAction} className="yard-done" data-words>
        <span>{action}</span>
      </button>
      {children}
    </section>
  )
}
