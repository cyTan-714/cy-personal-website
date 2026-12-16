import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { exerciseName } from '../../lib/builtInNames'
import { MAX_SETS, counts, isValidReps, isValidWeight, type PendingExercise, type PendingSet } from '../../lib/pendingSession'
import { secondaryButton } from '../buttonStyles'
import { textInput } from '../formStyles'
import { plainTile } from '../layoutStyles'
import { accentLink, quietLink } from './trackerStyles'

type Props = {
  exercise: PendingExercise
  number: number // its place in the session, from 1
  focusOnOpen: boolean // move the keyboard focus to its name when it opens (you jumped to it)
  onChange: (exercise: PendingExercise) => void
  onRemove: () => void
}

// The set number, kg, × and reps columns, shared by the column names and the rows so they line up. On
// phones (Part 103) a fifth column ticks each set that's filled in.
const columns = 'log-cols'

const numberField =
  'h-11 w-full min-w-0 rounded-xl border-0 bg-slate-100 phone-inset text-center font-display text-lg font-semibold text-slate-900 tabular-nums placeholder:text-slate-400 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-red-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500 dark:aria-[invalid=true]:ring-red-400'

// The exercise that's open in a session you're adding afterwards: its sets as kg × reps fields,
// already filled in from last time, so you only change what was different. Every set you fill in
// is saved. LogPast gives each exercise its own key, so moving to another one starts this afresh.
export default function PastExercise({ exercise, number, focusOnOpen, onChange, onRemove }: Props) {
  const { t } = useTranslation()
  const headingId = useId()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [noteOpen, setNoteOpen] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const showNote = noteOpen || exercise.note !== ''

  // When you jump here from the list, the button you pressed goes away, so the keyboard focus moves to
  // the exercise's name, which also scrolls it into view
  useEffect(() => {
    if (focusOnOpen) headingRef.current?.focus()
  }, [focusOnOpen])

  function changeSet(index: number, change: Partial<PendingSet>) {
    onChange({ ...exercise, sets: exercise.sets.map((set, position) => (position === index ? { ...set, ...change } : set)) })
  }

  // A new set, the same as the last one
  function addSet() {
    const last = exercise.sets.at(-1)
    onChange({ ...exercise, sets: [...exercise.sets, { weight: last?.weight ?? '', reps: last?.reps ?? '', done: false }] })
  }

  return (
    <section aria-labelledby={headingId} className={`${plainTile} p-3.5`}>
      <div className="flex items-baseline justify-between gap-2">
        <h2
          id={headingId}
          ref={headingRef}
          tabIndex={-1}
          className="scroll-mt-24 font-display text-lg leading-snug font-semibold text-slate-900 dark:text-white"
        >
          {t('tracker.log.numberedName', { number, name: exerciseName(exercise.exerciseId, exercise.name) })}
        </h2>
        <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">{t(`tracker.equipment.${exercise.equipment}`)}</span>
      </div>

      {/* Column names for sighted users; each field has its own label for screen readers */}
      <div aria-hidden="true" className={`${columns} mt-2 text-center text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400`}>
        <span>{t('tracker.log.set')}</span>
        <span>{t('tracker.log.kg')}</span>
        <span />
        <span>{t('tracker.log.reps')}</span>
        <span className="sm:hidden" />
      </div>
      <ol className="mt-1 space-y-1.5">
        {exercise.sets.map((set, index) => {
          // A set that's filled in must be filled in properly; the wrong field gets a red ring
          const filled = counts('past', set)
          const ticked = filled && isValidWeight(set.weight) && isValidReps(set.reps)
          return (
            <li key={index} className={columns}>
              <span className="text-center text-sm font-semibold text-slate-500 dark:text-slate-400">{index + 1}</span>
              <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                aria-label={t('tracker.log.setWeight', { number: index + 1 })}
                aria-invalid={filled && !isValidWeight(set.weight)}
                value={set.weight}
                placeholder="0"
                onChange={(event) => changeSet(index, { weight: event.target.value })}
                className={numberField}
              />
              <span aria-hidden="true" className="text-center text-slate-400">
                ×
              </span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                aria-label={t('tracker.log.setReps', { number: index + 1 })}
                aria-invalid={filled && !isValidReps(set.reps)}
                value={set.reps}
                placeholder="0"
                onChange={(event) => changeSet(index, { reps: event.target.value })}
                className={numberField}
              />
              {/* Phones: a tick once the set is filled in properly, an empty circle until then */}
              <span aria-hidden="true" className="flex justify-center sm:hidden">
                {ticked ? (
                  <span className="phone-glow flex size-5.5 items-center justify-center rounded-full bg-accent-600 text-white dark:bg-accent-400 dark:text-slate-950">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  </span>
                ) : (
                  <span className="size-5.5 rounded-full border-2 border-slate-300 dark:border-slate-600" />
                )}
              </span>
            </li>
          )
        })}
      </ol>

      <div className="mt-1 flex flex-wrap items-center gap-x-4">
        {exercise.sets.length < MAX_SETS && (
          <button type="button" onClick={addSet} className={accentLink}>
            <span aria-hidden="true">+&nbsp;</span>
            {t('tracker.log.addOneSet')}
          </button>
        )}
        {!showNote && (
          <button type="button" onClick={() => setNoteOpen(true)} className={accentLink}>
            {t('tracker.log.addNote')}
          </button>
        )}
      </div>
      {/* The quiet links on a row of their own, so the four never wrap into an odd shape on a phone */}
      <div className="-mt-2 flex flex-wrap items-center gap-x-4 max-sm:mt-1 max-sm:border-t max-sm:border-slate-900/8 max-sm:dark:border-white/8">
        {exercise.sets.length > 1 && (
          <button type="button" onClick={() => onChange({ ...exercise, sets: exercise.sets.slice(0, -1) })} className={quietLink}>
            {t('tracker.log.removeLastSet')}
          </button>
        )}
        <button type="button" onClick={() => setConfirmRemove(true)} className={`${quietLink} ml-auto max-sm:text-red-700/80 max-sm:dark:text-red-400/80`}>
          {t('tracker.log.removeExerciseShort')}
        </button>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">{t('tracker.log.pastHint')}</p>

      {confirmRemove && (
        <div className="mt-2 rounded-xl bg-red-50 p-3 dark:bg-red-950/40">
          <p className="text-sm text-slate-900 dark:text-white">{t('tracker.log.removeConfirm', { name: exerciseName(exercise.exerciseId, exercise.name) })}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={onRemove} className={secondaryButton}>
              {t('tracker.log.removeYes')}
            </button>
            <button type="button" autoFocus onClick={() => setConfirmRemove(false)} className={secondaryButton}>
              {t('tracker.log.removeNo')}
            </button>
          </div>
        </div>
      )}

      {showNote && (
        <div className="mt-2">
          <label htmlFor={`${headingId}-note`} className="text-sm font-medium text-slate-900 dark:text-white">
            {t('tracker.log.notes')}
          </label>
          <input
            id={`${headingId}-note`}
            type="text"
            maxLength={500}
            autoComplete="off"
            autoFocus={noteOpen && exercise.note === ''}
            value={exercise.note}
            onChange={(event) => onChange({ ...exercise, note: event.target.value })}
            placeholder={t('tracker.log.notesPlaceholder')}
            className={textInput}
          />
        </div>
      )}
    </section>
  )
}
