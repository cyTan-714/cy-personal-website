import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { exerciseName } from '../../lib/builtInNames'
import { MUSCLES, describeExercise, type Exercise, type Muscle } from '../../lib/tracker'
import Dialog from '../Dialog'
import { accentButton, choiceButton, choiceChosen, choiceIdle } from '../buttonStyles'
import { fieldInput } from '../formStyles'
import ExerciseDialog from './ExerciseDialog'

type Props = {
  exercises: Exercise[] // the built-in list and your own
  alreadyIn: number[] // ids already in the workout: shown, but they can't be picked twice
  alreadyInLabel?: string // what those rows say; "Already in this workout" when left out
  onAdd: (exerciseIds: number[]) => void
  onCreated: (exercise: Exercise) => void // a new exercise of your own, for the parent's list
  onClose: () => void
}

// The dashed row that adds an exercise of your own
const addOwnRow =
  'flex min-h-12 w-full items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 text-left text-sm font-semibold text-accent-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-accent-400 dark:hover:bg-slate-800'

function AddIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  )
}

type Filter = 'all' | 'yours' | Muscle

// An exercise's names to search, lower case: a built-in one is found by its English name too
// A built-in exercise is found by its English name too, whatever language the page is in
const names = (exercise: Exercise) => [exerciseName(exercise.id, exercise.name), exercise.name].map((name) => name.toLowerCase())

// Picks exercises to add to a workout: search, filter by muscle group, tick some, add them.
// When what you type isn't in the list, you can add it as your own exercise. Before you type anything, a
// row at the top of the list offers the same.
export default function ExercisePicker({ exercises, alreadyIn, alreadyInLabel, onAdd, onCreated, onClose }: Props) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [picked, setPicked] = useState<number[]>([])
  // The name of a new exercise of your own while its dialog is open
  const [newName, setNewName] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)

  const typed = query.trim()
  const search = typed.toLowerCase()
  const hasOwn = exercises.some((exercise) => exercise.isOwn)
  const filters: Filter[] = ['all', ...(hasOwn ? (['yours'] as const) : []), ...MUSCLES]
  const matches = exercises.filter((exercise) => {
    const inFilter = filter === 'all' || (filter === 'yours' ? exercise.isOwn : exercise.muscle === filter)
    return inFilter && names(exercise).some((name) => name.includes(search))
  })
  // Offer to add it as your own unless that exact name is already in the list (in either language)
  const canAddOwn = typed !== '' && !exercises.some((exercise) => names(exercise).includes(search))

  function toggle(exerciseId: number) {
    setPicked((current) =>
      current.includes(exerciseId) ? current.filter((id) => id !== exerciseId) : [...current, exerciseId],
    )
  }

  function pick(exerciseId: number) {
    setPicked((current) =>
      current.includes(exerciseId) || alreadyIn.includes(exerciseId) ? current : [...current, exerciseId],
    )
  }

  function handleCreated(exercise: Exercise) {
    onCreated(exercise)
    pick(exercise.id)
    setNewName(null)
    setQuery('')
    setNote(null)
  }

  // The name was in the list after all, for example with different capital letters
  function handleExisting(exerciseId: number) {
    const existing = exercises.find((exercise) => exercise.id === exerciseId)
    pick(exerciseId)
    setNewName(null)
    setQuery('')
    setNote(existing ? t('tracker.picker.found', { name: exerciseName(existing.id, existing.name) }) : null)
  }

  return (
    <Dialog
      title={t('tracker.picker.title')}
      onClose={onClose}
      footer={
        <button
          type="button"
          disabled={picked.length === 0}
          onClick={() => onAdd(picked)}
          className={`${accentButton} w-full`}
        >
          {picked.length === 0 ? t('tracker.picker.pickSome') : t('tracker.picker.add', { count: picked.length })}
        </button>
      }
    >
      {/* The search box and filters stay in view while the list scrolls under them */}
      <div className="sticky -top-4 z-10 -mx-5 -mt-4 space-y-3 bg-white px-5 pt-4 pb-3 dark:bg-slate-900">
        <label htmlFor="exercise-search" className="sr-only">
          {t('tracker.picker.search')}
        </label>
        <input
          id="exercise-search"
          type="search"
          autoComplete="off"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setNote(null)
          }}
          placeholder={t('tracker.picker.searchPlaceholder')}
          className={fieldInput}
        />
        {/* On phones the filters scroll sideways; on wider screens they wrap */}
        <div
          role="group"
          aria-label={t('tracker.picker.filter')}
          className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        >
          {filters.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={`${choiceButton} shrink-0 ${filter === value ? choiceChosen : choiceIdle}`}
            >
              {value === 'all'
                ? t('tracker.picker.all')
                : value === 'yours'
                  ? t('tracker.picker.yours')
                  : t(`tracker.muscles.${value}`)}
            </button>
          ))}
        </div>
      </div>

      {note && (
        <p role="status" className="mb-2 text-sm text-accent-700 dark:text-accent-400">
          {note}
        </p>
      )}

      {typed === '' && (
        <button type="button" onClick={() => setNewName('')} className={addOwnRow}>
          <AddIcon />
          {t('tracker.picker.addYours')}
        </button>
      )}

      <ul aria-label={t('tracker.picker.list')} className="divide-y divide-slate-200 dark:divide-slate-800">
        {matches.map((exercise) => {
          const added = alreadyIn.includes(exercise.id)
          const chosen = added || picked.includes(exercise.id)
          return (
            <li key={exercise.id}>
              <button
                type="button"
                aria-pressed={chosen}
                disabled={added}
                onClick={() => toggle(exercise.id)}
                className="flex min-h-14 w-full items-center gap-3 py-2 text-left disabled:cursor-default"
              >
                <span className={`min-w-0 flex-1 ${added ? 'opacity-60' : ''}`}>
                  <span className="block font-medium text-slate-900 dark:text-white">{exerciseName(exercise.id, exercise.name)}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    {added ? (alreadyInLabel ?? t('tracker.picker.alreadyIn')) : describeExercise(t, exercise)}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full ${
                    !chosen
                      ? 'border-2 border-slate-300 dark:border-slate-600'
                      : added
                        ? 'bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-300'
                        : 'bg-accent-700 text-white dark:bg-accent-400 dark:text-slate-950'
                  }`}
                >
                  {chosen && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      {matches.length === 0 && (
        <p className="py-4 text-sm text-slate-500 dark:text-slate-400">{t('tracker.picker.noMatch')}</p>
      )}

      {canAddOwn && (
        <button
          type="button"
          onClick={() => setNewName(typed)}
          className={`${addOwnRow} mt-2`}
        >
          <AddIcon />
          {t('tracker.picker.addOwn', { name: typed })}
        </button>
      )}

      {newName !== null && (
        <ExerciseDialog
          initialName={newName}
          onSaved={handleCreated}
          onExisting={handleExisting}
          onClose={() => setNewName(null)}
        />
      )}
    </Dialog>
  )
}
