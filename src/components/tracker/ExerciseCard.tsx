import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  MAX_SETS,
  counts,
  describeSets,
  isValidReps,
  isValidWeight,
  recordSetIndex,
  toNumber,
  type PendingExercise,
  type PendingSession,
  type PendingSet,
} from '../../lib/pendingSession'
import { describeExercise, formatDay, formatKg, type SetValues } from '../../lib/tracker'
import { rowIconButton, secondaryButton } from '../buttonStyles'
import { textInput } from '../formStyles'
import { plainTile } from '../layoutStyles'

type Props = {
  exercise: PendingExercise
  number: number // its place in the session, from 1
  total: number // how many exercises the session has
  mode: PendingSession['mode']
  open: boolean
  onOpen: () => void
  // setDoneAt is when a set was just ticked off (in milliseconds), so the rest countdown can start
  onChange: (exercise: PendingExercise, setDoneAt?: number) => void
  onRemove: () => void
  onNext?: () => void // opens the next exercise; left out on the last one
}

// The kg and reps fields. Each one sets its own width where it's used (kg: flex-1, reps:
// w-14). A width in here as well would clash with those, and which one wins is up to the
// order of Tailwind's CSS, not the order of the classes.
const numberInput =
  'h-11 min-w-0 rounded-xl border-0 bg-slate-100 px-1 text-center font-display text-base font-semibold text-slate-900 tabular-nums placeholder:text-slate-400 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-red-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500 dark:aria-[invalid=true]:ring-red-400'

const pill = 'rounded-full border px-2.5 py-0.5 text-xs font-semibold'
const bestPill = `${pill} border-amber-500/50 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/10 dark:text-amber-300`
const firstPill = `${pill} border-slate-300 text-slate-500 dark:border-slate-700 dark:text-slate-400`

const recordBadge = 'inline-flex h-6 items-center rounded-md bg-amber-400 px-1.5 text-[11px] font-bold text-slate-950'

// The "Last time" column needs room: from 380px wide (most phones) it shows, below that it hides
const lastTimeColumn = 'hidden w-14 shrink-0 min-[380px]:block'

// Column widths, shared by the column names and the fields so they line up. On a phone the kg
// field takes the room that's left (weights need more digits than reps); from 640px wide
// both are the same fixed width, so the kg field doesn't stretch across a wide card.
const kgColumn = 'flex-1 sm:w-36 sm:flex-none'
const repsColumn = 'w-14 shrink-0 sm:w-36'

// One exercise in a session. Open, it shows its sets to fill in (and to tick off, live);
// closed, a one-line summary. Live sessions and sessions added afterwards share it.
export default function ExerciseCard({ exercise, number, total, mode, open, onOpen, onChange, onRemove, onNext }: Props) {
  const { t } = useTranslation()
  const headingId = useId()
  const [confirmRemove, setConfirmRemove] = useState(false)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const wasOpen = useRef(open)
  const live = mode === 'live'

  // When the card opens (you tapped it, or Next exercise), the button you pressed goes away,
  // so the keyboard focus moves to the card's name, which also scrolls it into view
  useEffect(() => {
    if (open && !wasOpen.current) headingRef.current?.focus()
    wasOpen.current = open
  }, [open])
  const record = recordSetIndex(mode, exercise)
  // The "Last time" column only shows when there's a last time to show: not for an exercise added
  // from the picker, or one in a saved session you're changing
  const showLast = exercise.lastTime.length > 0

  function changeSet(index: number, change: Partial<PendingSet>, setDoneAt?: number) {
    const sets = exercise.sets.map((set, position) => (position === index ? { ...set, ...change } : set))
    onChange({ ...exercise, sets }, setDoneAt)
  }

  // A new set, the same as the last one
  function addSet() {
    const last = exercise.sets.at(-1)
    onChange({ ...exercise, sets: [...exercise.sets, { weight: last?.weight ?? '', reps: last?.reps ?? '', done: false }] })
  }

  function removeLastSet() {
    onChange({ ...exercise, sets: exercise.sets.slice(0, -1) })
  }

  // +2.5 kg and +1 rep change the next set that isn't ticked off yet, or the last set
  function bump(kg: number, reps: number) {
    if (exercise.sets.length === 0) return
    const nextUndone = exercise.sets.findIndex((set) => !set.done)
    const index = nextUndone === -1 ? exercise.sets.length - 1 : nextUndone
    const set = exercise.sets[index]
    const weight = toNumber(set.weight)
    const setReps = toNumber(set.reps)
    changeSet(index, {
      weight: kg ? String(Math.round(((Number.isFinite(weight) ? weight : 0) + kg) * 100) / 100) : set.weight,
      reps: reps ? String((Number.isFinite(setReps) ? setReps : 0) + reps) : set.reps,
    })
  }

  // The closed card's line: "3 sets · last 22 kg × 10" before you start, "2 of 3 sets done"
  // after, and "3 sets · 57.5 kg × 5, 5, 5" for a session added afterwards
  function summary() {
    const count = exercise.sets.length
    if (live) {
      const done = exercise.sets.filter((set) => set.done).length
      if (done > 0) return t('tracker.log.setsDone', { done, count })
      const top = exercise.lastTime.reduce<SetValues | null>(
        (heaviest, set) => (heaviest === null || set.weightKg > heaviest.weightKg ? set : heaviest),
        null,
      )
      return top
        ? t('tracker.log.setsLast', { count, last: `${formatKg(top.weightKg)} kg × ${top.reps}` })
        : t('tracker.log.setCount', { count })
    }
    const sets = describeSets(mode, exercise)
    if (sets === null) return t('tracker.log.noSets')
    const filled = exercise.sets.filter((set) => counts(mode, set)).length
    return `${t('tracker.log.setCount', { count: filled })} · ${sets}`
  }

  const numberBadge = (
    <span
      aria-hidden="true"
      className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
    >
      {number}
    </span>
  )

  if (!open) {
    return (
      <button
        type="button"
        aria-expanded={false}
        onClick={onOpen}
        className={`${plainTile} flex w-full items-center gap-3 p-4 text-left transition hover:border-slate-300 dark:hover:border-slate-700`}
      >
        {numberBadge}
        <span className="min-w-0 flex-1">
          <span className="block font-medium text-slate-900 dark:text-white">{exercise.name}</span>
          <span className="block truncate text-sm text-slate-500 dark:text-slate-400">{summary()}</span>
        </span>
        {record !== -1 && (
          <span className={recordBadge}>
            <span aria-hidden="true">{t('tracker.log.recordShort')}</span>
            <span className="sr-only">{t('tracker.log.record')}</span>
          </span>
        )}
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-slate-400">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
    )
  }

  return (
    <section aria-labelledby={headingId} className={`${plainTile} p-4 sm:p-5`}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">
            {t('tracker.log.exerciseOf', { number, total })}
          </p>
          <h2
            id={headingId}
            ref={headingRef}
            tabIndex={-1}
            className="mt-1 scroll-mt-44 text-xl leading-snug font-semibold text-slate-900 dark:text-white"
          >
            {exercise.name}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-xs text-slate-500 dark:text-slate-400">{describeExercise(t, exercise)}</span>
            {exercise.best ? (
              <span className={bestPill}>
                {t('tracker.log.best', { weight: formatKg(exercise.best.weightKg), reps: exercise.best.reps })}
              </span>
            ) : (
              exercise.hasHistory && <span className={firstPill}>{t('tracker.log.firstTime')}</span>
            )}
          </div>
        </div>
        <button
          type="button"
          aria-label={t('tracker.log.removeExercise', { name: exercise.name })}
          onClick={() => setConfirmRemove(true)}
          className={`${rowIconButton} -mt-1 -mr-2`}
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 6h18" />
            <path d="M8 6V4h8v2" />
            <path d="M19 6l-1 14H6L5 6" />
          </svg>
        </button>
      </div>

      {confirmRemove && (
        <div className="mt-3 rounded-xl bg-red-50 p-3 dark:bg-red-950/40">
          <p className="text-sm text-slate-900 dark:text-white">{t('tracker.log.removeConfirm', { name: exercise.name })}</p>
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

      {exercise.lastDoneAt && (
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          {t('tracker.log.filledFrom', { date: formatDay(exercise.lastDoneAt) })}
        </p>
      )}

      {/* Column names for sighted users; each field has its own label for screen readers */}
      <div aria-hidden="true" className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
        <span className="w-8 shrink-0 text-center">{t('tracker.log.set')}</span>
        {showLast && <span className={`${lastTimeColumn} text-center`}>{t('tracker.log.lastTime')}</span>}
        <span className={`${kgColumn} text-center`}>{t('tracker.log.kg')}</span>
        <span className="w-3 shrink-0" />
        <span className={`${repsColumn} text-center`}>{t('tracker.log.reps')}</span>
        {live && <span className="w-11 shrink-0 text-center">{t('tracker.log.done')}</span>}
      </div>

      <ol className="mt-1.5 space-y-2">
        {exercise.sets.map((set, index) => {
          // A set that counts must be filled in properly; the wrong field gets a red ring
          const checked = counts(mode, set)
          const previous = exercise.lastTime[index]
          return (
            <li key={index} className="flex items-center gap-1.5">
              <span className="flex w-8 shrink-0 justify-center text-sm font-semibold text-slate-600 dark:text-slate-300">
                {index === record ? (
                  <span className={recordBadge}>
                    <span aria-hidden="true">{t('tracker.log.recordShort')}</span>
                    <span className="sr-only">{t('tracker.log.record')}</span>
                  </span>
                ) : (
                  index + 1
                )}
              </span>
              {showLast && (
                <span className={`${lastTimeColumn} text-center text-xs text-slate-500 tabular-nums dark:text-slate-400`}>
                  {previous ? (
                    <>
                      <span aria-hidden="true">{`${formatKg(previous.weightKg)} × ${previous.reps}`}</span>
                      <span className="sr-only">
                        {t('tracker.log.lastTimeValue', { weight: formatKg(previous.weightKg), reps: previous.reps })}
                      </span>
                    </>
                  ) : (
                    <span aria-hidden="true">–</span>
                  )}
                </span>
              )}
              <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                aria-label={t('tracker.log.setWeight', { number: index + 1 })}
                aria-invalid={checked && !isValidWeight(set.weight)}
                value={set.weight}
                placeholder="0"
                onChange={(event) => changeSet(index, { weight: event.target.value })}
                className={`${numberInput} ${kgColumn}`}
              />
              <span aria-hidden="true" className="w-3 shrink-0 text-center text-slate-400">
                ×
              </span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                aria-label={t('tracker.log.setReps', { number: index + 1 })}
                aria-invalid={checked && !isValidReps(set.reps)}
                value={set.reps}
                placeholder="0"
                onChange={(event) => changeSet(index, { reps: event.target.value })}
                className={`${numberInput} ${repsColumn}`}
              />
              {live && (
                <button
                  type="button"
                  aria-pressed={set.done}
                  aria-label={t('tracker.log.setDone', { number: index + 1 })}
                  onClick={() => changeSet(index, { done: !set.done }, set.done ? undefined : Date.now())}
                  className={`flex size-11 shrink-0 items-center justify-center rounded-full transition ${
                    set.done
                      ? 'bg-accent-700 text-white dark:bg-accent-400 dark:text-slate-950'
                      : 'border-2 border-slate-300 text-slate-400 hover:border-slate-400 dark:border-slate-600'
                  }`}
                >
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </button>
              )}
            </li>
          )
        })}
      </ol>

      <div className="mt-3 flex flex-wrap gap-2">
        {live && (
          <>
            <button type="button" onClick={() => bump(exercise.weightStep, 0)} className={secondaryButton}>
              {t('tracker.log.addKg', { value: formatKg(exercise.weightStep) })}
            </button>
            <button type="button" onClick={() => bump(0, 1)} className={secondaryButton}>
              {t('tracker.log.addRep')}
            </button>
          </>
        )}
        {exercise.sets.length < MAX_SETS && (
          <button type="button" onClick={addSet} className={secondaryButton}>
            {t('tracker.log.addSet')}
          </button>
        )}
        {exercise.sets.length > 1 && (
          <button
            type="button"
            onClick={removeLastSet}
            className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-slate-500 hover:text-slate-900 hover:underline dark:text-slate-400 dark:hover:text-white"
          >
            {t('tracker.log.removeLastSet')}
          </button>
        )}
      </div>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
        {live ? t('tracker.log.liveHint', { value: formatKg(exercise.weightStep) }) : t('tracker.log.pastHint')}
      </p>

      <div className="mt-4">
        <label htmlFor={`${headingId}-note`} className="text-sm font-medium text-slate-900 dark:text-white">
          {t('tracker.log.notes')}
        </label>
        <input
          id={`${headingId}-note`}
          type="text"
          maxLength={500}
          autoComplete="off"
          value={exercise.note}
          onChange={(event) => onChange({ ...exercise, note: event.target.value })}
          placeholder={t('tracker.log.notesPlaceholder')}
          className={textInput}
        />
      </div>

      {onNext && (
        <button type="button" onClick={onNext} className={`${secondaryButton} mt-4 w-full justify-center`}>
          {t('tracker.log.nextExercise')}
        </button>
      )}
    </section>
  )
}
