import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { exerciseName } from '../../lib/builtInNames'
import {
  canStepReps,
  canStepWeight,
  gainOnLastTime,
  laterSetText,
  nextSetIndex,
  setText,
  shortSets,
  stepReps,
  stepWeight,
  wouldBeRecord,
} from '../../lib/liveLog'
import {
  MAX_SETS,
  isValidReps,
  isValidWeight,
  recordSetIndex,
  type PendingExercise,
  type PendingSet,
} from '../../lib/pendingSession'
import { describeExercise, formatDay, formatKg } from '../../lib/tracker'
import { secondaryButton } from '../buttonStyles'
import { textInput } from '../formStyles'
import { plainTile } from '../layoutStyles'
import SetStepper from './SetStepper'
import { accentLink, bestPill, firstPill, quietLink, recordBadge } from './trackerStyles'

type Props = {
  exercise: PendingExercise
  nextName: string | null // the exercise to go to once this one's done, or null when it's the last
  focusOnOpen: boolean // move the keyboard focus to its name when it opens (you jumped to it)
  // setDoneAt is when a set was just ticked off (in milliseconds), so the rest countdown can start
  onChange: (exercise: PendingExercise, setDoneAt?: number) => void
  onRemove: () => void
  onNext: () => void
  onFinish: () => void
}

// The exercise you're on in a live session, one set at a time. Every set has a row, in order: done
// sets you can tap to change, the next set in a box with − and + for its weight and reps and a big
// Done, and the sets after it greyed out, so you can see how many are left. LogLive
// gives each exercise its own key, so moving to another one starts this afresh (nothing tapped).
export default function LiveExercise({ exercise, nextName, focusOnOpen, onChange, onRemove, onNext, onFinish }: Props) {
  const { t } = useTranslation()
  const headingId = useId()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [changing, setChanging] = useState<number | null>(null) // a done set you tapped to change
  const [noteOpen, setNoteOpen] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [addedIndex, setAddedIndex] = useState<number | null>(null) // the set "Add a set" just made, so it can glow

  // When you jump here from the list, the button you pressed goes away, so the keyboard focus moves to
  // the exercise's name, which also scrolls it into view
  useEffect(() => {
    if (focusOnOpen) headingRef.current?.focus()
  }, [focusOnOpen])

  const record = recordSetIndex('live', exercise)
  const upNext = nextSetIndex(exercise)
  // The tapped set only counts while it's still ticked off
  const changingIndex = changing !== null && exercise.sets[changing]?.done ? changing : null
  const boxIndex = changingIndex ?? (upNext === -1 ? null : upNext)
  const boxSet = boxIndex === null ? null : exercise.sets[boxIndex]
  const showNote = noteOpen || exercise.note !== ''

  function changeSet(index: number, change: Partial<PendingSet>, setDoneAt?: number) {
    const sets = exercise.sets.map((set, position) => (position === index ? { ...set, ...change } : set))
    onChange({ ...exercise, sets }, setDoneAt)
  }

  // A new set, the same as the last one. When every set was done, it becomes the next one to do.
  function addSet() {
    const last = exercise.sets.at(-1)
    setAddedIndex(exercise.sets.length)
    onChange({ ...exercise, sets: [...exercise.sets, { weight: last?.weight ?? '', reps: last?.reps ?? '', done: false }] })
  }

  // Once the glow has faded, forget which set was added, or it would glow again when that set's row
  // turns into the box
  function clearGlow() {
    setAddedIndex(null)
  }

  function removeSet(index: number) {
    setChanging(null)
    setAddedIndex(null)
    onChange({ ...exercise, sets: exercise.sets.filter((_, position) => position !== index) })
  }

  function untick(index: number) {
    setChanging(null)
    changeSet(index, { done: false })
  }

  function gainText(set: PendingSet, index: number) {
    const gain = gainOnLastTime(set, exercise.lastTime[index])
    if (gain === null) return null
    return 'kg' in gain ? t('tracker.log.gainKg', { value: formatKg(gain.kg) }) : t('tracker.log.gainReps', { count: gain.reps })
  }

  // The set you're on (or a done set you tapped), with − and + for its weight and reps. It's drawn in
  // the list at its own place; glow is the just-added ring when "Add a set" made it the next set.
  function renderBox(boxSet: PendingSet, boxIndex: number, glow: string) {
    return (
      <div
        onAnimationEnd={clearGlow}
        className={`phone-current rounded-2xl border-[1.5px] border-accent-500 bg-accent-50 p-3 dark:border-accent-400/70 dark:bg-accent-400/10 ${glow}`}
      >
        <p className="flex items-baseline justify-between gap-2 text-[13px]">
          <span className="font-semibold text-accent-800 dark:text-accent-300">
            {changingIndex !== null
              ? t('tracker.log.changingSet', { number: boxIndex + 1, total: exercise.sets.length })
              : t('tracker.log.upNextSet', { number: boxIndex + 1, total: exercise.sets.length })}
          </span>
          {exercise.lastTime[boxIndex] && (
            <span className="text-slate-600 dark:text-slate-300">
              {t('tracker.log.lastTimeSet', {
                value: shortSets([exercise.lastTime[boxIndex]]),
              })}
            </span>
          )}
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2.5">
          <SetStepper
            id={`${headingId}-kg`}
            label={t('tracker.log.kg')}
            fieldLabel={t('tracker.log.setWeight', { number: boxIndex + 1 })}
            value={boxSet.weight}
            inputMode="decimal"
            invalid={!isValidWeight(boxSet.weight)}
            downLabel={t('tracker.log.kgLess', { value: formatKg(exercise.weightStep) })}
            upLabel={t('tracker.log.kgMore', { value: formatKg(exercise.weightStep) })}
            canDown={canStepWeight(boxSet.weight, -1)}
            canUp={canStepWeight(boxSet.weight, 1)}
            onStep={(direction) => changeSet(boxIndex, { weight: stepWeight(boxSet.weight, exercise.weightStep, direction) })}
            onType={(weight) => changeSet(boxIndex, { weight })}
          />
          <SetStepper
            id={`${headingId}-reps`}
            label={t('tracker.log.reps')}
            fieldLabel={t('tracker.log.setReps', { number: boxIndex + 1 })}
            value={boxSet.reps}
            inputMode="numeric"
            invalid={!isValidReps(boxSet.reps)}
            downLabel={t('tracker.log.repFewer')}
            upLabel={t('tracker.log.repMore')}
            canDown={canStepReps(boxSet.reps, -1)}
            canUp={canStepReps(boxSet.reps, 1)}
            onStep={(direction) => changeSet(boxIndex, { reps: stepReps(boxSet.reps, direction) })}
            onType={(reps) => changeSet(boxIndex, { reps })}
          />
        </div>
        {changingIndex === null && wouldBeRecord('live', exercise, boxIndex) && (
          <p className="mt-2 text-[13px] font-semibold text-amber-800 dark:text-amber-300">{t('tracker.log.willBeRecord')}</p>
        )}
        {changingIndex === null ? (
          <button
            type="button"
            disabled={!isValidWeight(boxSet.weight) || !isValidReps(boxSet.reps)}
            onClick={() => changeSet(boxIndex, { done: true }, Date.now())}
            className="mt-2.5 flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl accent-fill bg-accent-700 text-base font-semibold text-white transition hover:bg-accent-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-accent-400 dark:text-slate-950 dark:hover:bg-accent-300"
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 6 9 17l-5-5" />
            </svg>
            {t('tracker.log.doneSet')}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setChanging(null)}
            className="mt-2.5 flex min-h-13 w-full items-center justify-center rounded-2xl bg-slate-900 text-base font-semibold text-white transition hover:bg-slate-700 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
          >
            {t('tracker.log.doneChanging')}
          </button>
        )}
        <div className="flex flex-wrap gap-x-4">
          {changingIndex !== null && (
            <button type="button" onClick={() => untick(boxIndex)} className={quietLink}>
              {t('tracker.log.untick')}
            </button>
          )}
          {exercise.sets.length > 1 && (
            <button type="button" onClick={() => removeSet(boxIndex)} className={quietLink}>
              {t('tracker.log.removeSet')}
            </button>
          )}
        </div>
      </div>
    )
  }

  const lastLine =
    exercise.lastTime.length > 0 && exercise.lastDoneAt
      ? t('tracker.log.lastTimeLine', { date: formatDay(exercise.lastDoneAt), sets: shortSets(exercise.lastTime) })
      : null

  const recordMark = (
    <span className={recordBadge}>
      <span aria-hidden="true">{t('tracker.log.recordShort')}</span>
      <span className="sr-only">{t('tracker.log.record')}</span>
    </span>
  )

  return (
    <section aria-labelledby={headingId} className={`${plainTile} mt-3 p-4`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2
            id={headingId}
            ref={headingRef}
            tabIndex={-1}
            className="scroll-mt-24 font-display text-[22px] leading-tight font-semibold text-slate-900 dark:text-white"
          >
            {exerciseName(exercise.exerciseId, exercise.name)}
          </h2>
          <p className="mt-0.5 text-[13px] text-slate-500 dark:text-slate-400">
            {describeExercise(t, exercise)}
            {lastLine && ` · ${lastLine}`}
          </p>
        </div>
        {exercise.best ? (
          <span className={bestPill}>
            {t('tracker.log.best', { weight: formatKg(exercise.best.weightKg), reps: exercise.best.reps })}
          </span>
        ) : (
          exercise.hasHistory && <span className={firstPill}>{t('tracker.log.firstTime')}</span>
        )}
      </div>

      {exercise.sets.length > 0 && (
        <ol className="mt-3 space-y-1.5">
          {exercise.sets.map((set, index) => {
            const glow = index === addedIndex ? 'just-added' : ''
            if (index === boxIndex && boxSet && !set.done) return <li key={index}>{renderBox(boxSet, index, glow)}</li>
            // Sets still to come show what they'll start at, greyed out: they open one at a time as you go
            if (!set.done) {
              const text = laterSetText(t, set)
              return (
                <li
                  key={index}
                  onAnimationEnd={clearGlow}
                  className={`flex min-h-11 items-center gap-2.5 rounded-xl border border-dashed border-slate-300 px-3 text-slate-500 dark:border-slate-700 dark:text-slate-400 ${glow}`}
                >
                  <span aria-hidden="true" className="w-5 shrink-0 text-[15px] font-semibold">
                    {index + 1}
                  </span>
                  <span aria-hidden="true" className="min-w-0 flex-1 truncate font-display text-[15px] tabular-nums">
                    {text}
                  </span>
                  {index === upNext && (
                    <span aria-hidden="true" className="shrink-0 text-xs font-semibold">
                      {t('tracker.log.upNextTag')}
                    </span>
                  )}
                  <span className="sr-only">{t('tracker.log.laterSetLabel', { number: index + 1, set: text })}</span>
                </li>
              )
            }
            const gain = gainText(set, index)
            const label = t('tracker.log.changeSetLabel', { number: index + 1, set: setText(t, set) })
            return (
              <li key={index}>
                <button
                  type="button"
                  aria-pressed={index === changingIndex}
                  aria-label={index === record ? `${label} ${t('tracker.log.record')}` : label}
                  onClick={() => setChanging(index === changingIndex ? null : index)}
                  className="phone-inset flex min-h-11 w-full items-center gap-2.5 rounded-xl bg-slate-50 px-3 text-left transition hover:bg-slate-100 aria-pressed:ring-2 aria-pressed:ring-accent-600 dark:bg-slate-800 dark:hover:bg-slate-700 dark:aria-pressed:ring-accent-400"
                >
                  <span className="w-5 shrink-0 text-[15px] font-semibold text-slate-500 dark:text-slate-400">{index + 1}</span>
                  <span className="shrink-0 font-display text-[15px] font-semibold text-slate-900 tabular-nums dark:text-white">
                    {setText(t, set)}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-xs text-accent-700 dark:text-accent-300">{gain}</span>
                  {index === record && recordMark}
                  <span aria-hidden="true" className="flex size-6.5 shrink-0 items-center justify-center rounded-full bg-accent-700 text-white dark:bg-accent-400 dark:text-slate-950">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  </span>
                </button>
                {/* A done set you tapped keeps its row, with the box to change it right under it */}
                {index === changingIndex && boxSet && <div className="mt-1.5">{renderBox(boxSet, index, '')}</div>}
              </li>
            )
          })}
        </ol>
      )}

      {upNext === -1 && exercise.sets.length > 0 && changingIndex === null && (
        <div className="mt-2 flex items-center justify-between gap-3 rounded-2xl bg-slate-100 p-3 dark:bg-slate-800">
          <span className="text-sm text-slate-700 dark:text-slate-300">{t('tracker.log.allSetsDone', { count: exercise.sets.length })}</span>
          <button
            type="button"
            onClick={nextName ? onNext : onFinish}
            className="min-h-11 shrink-0 rounded-xl bg-slate-900 px-3.5 text-sm font-semibold text-white transition hover:bg-slate-700 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
          >
            {nextName ? t('tracker.log.nextNamed', { name: nextName }) : t('tracker.log.finish')}
          </button>
        </div>
      )}

      <div className="mt-1 flex flex-wrap items-center gap-x-4 max-sm:mt-3 max-sm:border-t max-sm:border-slate-900/8 max-sm:dark:border-white/8">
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
        <button type="button" onClick={() => setConfirmRemove(true)} className={`${quietLink} ml-auto max-sm:text-red-700/80 max-sm:dark:text-red-400/80`}>
          {t('tracker.log.removeExerciseShort')}
        </button>
      </div>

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
