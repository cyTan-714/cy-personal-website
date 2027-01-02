import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { exerciseName } from '../../lib/builtInNames'
import { MUSCLES, describeExercise, type Exercise, type Muscle } from '../../lib/tracker'
import Dialog from '../Dialog'
import KitRow from '../start/KitRow'
import YardTick from '../yard/YardTick'
import ExerciseDialog from './ExerciseDialog'

type Props = {
  exercises: Exercise[] // the built-in list and your own
  alreadyIn: number[] // ids already in the workout: shown, but they can't be picked twice
  alreadyInLabel?: string // what those rows say; "Already in this workout" when left out
  onAdd: (exerciseIds: number[]) => void
  onCreated: (exercise: Exercise) => void // a new exercise of your own, for the parent's list
  onClose: () => void
}

type Filter = 'all' | 'yours' | Muscle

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
      board
      sheet
      tall
      rise
      title={t('tracker.picker.title')}
      onClose={onClose}
      footer={
        <button
          type="button"
          disabled={picked.length === 0}
          onClick={() => onAdd(picked)}
          className="clay-button clay-orange board-go"
        >
          {picked.length === 0 ? t('tracker.picker.pickSome') : t('tracker.picker.add', { count: picked.length })}
        </button>
      }
    >
      {/* The search box and filters stay in view while the list scrolls under them */}
      <div className="board-search">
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
        />
        {/* On phones the filters scroll sideways; on wider screens they wrap */}
        <div role="group" aria-label={t('tracker.picker.filter')} className="board-filters">
          {filters.map((value) => (
            <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>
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
        <p role="status" className="kit-slip">
          {note}
        </p>
      )}

      <ul aria-label={t('tracker.picker.list')} className="board-rows">
        {typed === '' && <KitRow title={t('tracker.picker.addYours')} icon="plus" onClick={() => setNewName('')} />}
        {matches.map((exercise) => {
          const added = alreadyIn.includes(exercise.id)
          return (
            <li key={exercise.id}>
              <button type="button" aria-pressed={added || picked.includes(exercise.id)} disabled={added} onClick={() => toggle(exercise.id)} className="kit-row board-pick">
                <span className="kit-words">
                  <b>
                    <span>{exerciseName(exercise.id, exercise.name)}</span>
                  </b>
                  <small>{added ? (alreadyInLabel ?? t('tracker.picker.alreadyIn')) : describeExercise(t, exercise)}</small>
                </span>
                <YardTick />
              </button>
            </li>
          )
        })}
      </ul>

      {matches.length === 0 && <p className="kit-quiet">{t('tracker.picker.noMatch')}</p>}

      {canAddOwn && (
        <ul className="board-rows">
          <KitRow title={t('tracker.picker.addOwn', { name: typed })} icon="plus" onClick={() => setNewName(typed)} />
        </ul>
      )}

      {newName !== null && (
        <ExerciseDialog
          board
          initialName={newName}
          onSaved={handleCreated}
          onExisting={handleExisting}
          onClose={() => setNewName(null)}
        />
      )}
    </Dialog>
  )
}
