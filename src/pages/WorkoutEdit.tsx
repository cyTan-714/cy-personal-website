import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import BackLink from '../components/BackLink'
import PageHeader from '../components/PageHeader'
import SectionHeading from '../components/SectionHeading'
import { accentButton, choiceButton, choiceChosen, choiceIdle, rowIconButton, secondaryButton } from '../components/buttonStyles'
import { fieldLabel, formError, textInput } from '../components/formStyles'
import { tile } from '../components/layoutStyles'
import CoverArt from '../components/tracker/CoverArt'
import CoverPicker from '../components/tracker/CoverPicker'
import ExerciseDialog from '../components/tracker/ExerciseDialog'
import DragGrip from '../components/tracker/DragGrip'
import ExercisePicker from '../components/tracker/ExercisePicker'
import { useDragReorder } from '../hooks/useDragReorder'
import { usePageMeta } from '../hooks/usePageMeta'
import { exerciseName, starterName } from '../lib/builtInNames'
import { isWorkoutCover } from '../lib/workoutCovers'
import { moveItem } from '../lib/dragOrder'
import { ApiError } from '../lib/api'
import {
  createWorkout,
  deleteWorkout,
  describeExercise,
  formatKg,
  getExercises,
  getStarterWorkouts,
  getWorkout,
  matchesStarter,
  updateWorkout,
  type Exercise,
  type StarterTemplate,
  type Workout,
} from '../lib/tracker'

const dangerButton =
  'inline-flex min-h-11 items-center rounded-xl bg-red-700 px-4.5 text-sm font-semibold text-white transition hover:bg-red-800 disabled:cursor-wait disabled:opacity-60 dark:bg-red-500 dark:text-slate-950 dark:hover:bg-red-400'

// /dashboard/workouts/new creates a workout; /dashboard/workouts/4 edits workout 4.
// The key gives each workout a fresh form: going from one workout to another starts over.
export default function WorkoutEdit() {
  const { id } = useParams()
  return <WorkoutForm key={id ?? 'new'} workoutId={id === undefined ? null : Number(id)} />
}

type FormProps = {
  workoutId: number | null // null for a new workout
}

function WorkoutForm({ workoutId }: FormProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const isNew = workoutId === null
  usePageMeta({ title: isNew ? t('tracker.edit.newTitle') : t('tracker.edit.editTitle') })

  // Every exercise you can pick from, the workout as saved, and the form itself:
  // its name and its exercises (by id) in order
  const [exercises, setExercises] = useState<Exercise[] | null>(null)
  const [workout, setWorkout] = useState<Workout | null>(null)
  const [name, setName] = useState('')
  const [exerciseIds, setExerciseIds] = useState<number[]>([])
  // The cover's key (lib/workoutCovers.ts), or null for none
  const [cover, setCover] = useState<string | null>(null)
  // Push, Pull and Leg day, to start a new workout from. Empty when editing, or if they didn't load.
  const [starters, setStarters] = useState<StarterTemplate[]>([])

  const [loadError, setLoadError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'saving' | 'deleting' | null>(null)
  const [picking, setPicking] = useState(false)
  const [details, setDetails] = useState<Exercise | null>(null) // the exercise whose dialog is open
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [choosingCover, setChoosingCover] = useState(false)

  // Load the exercises, and the workout when editing one (or the starter templates for a new one), all
  // at the same time. The templates are only a shortcut, so the form works without them.
  useEffect(() => {
    let cancelled = false
    Promise.all([
      getExercises(),
      workoutId === null ? null : getWorkout(workoutId),
      workoutId === null ? getStarterWorkouts().catch(() => []) : [],
    ])
      .then(([allExercises, loaded, templates]) => {
        if (cancelled) return
        setExercises(allExercises)
        setStarters(templates)
        if (loaded) {
          setWorkout(loaded)
          setName(loaded.name)
          setExerciseIds(loaded.exercises.map((exercise) => exercise.exerciseId))
          setCover(loaded.cover ?? null)
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return
        const notFound = err instanceof ApiError && err.status === 404
        setLoadError(notFound ? t('tracker.edit.notFound') : err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [workoutId, t])

  const { listRef, drag, gripProps, itemProps } = useDragReorder(move)
  const exerciseById = new Map((exercises ?? []).map((exercise) => [exercise.id, exercise]))
  const canSave = name.trim() !== '' && exerciseIds.length > 0 && busy === null
  // "Start from" shows while the form is empty or still exactly a template, so picking one can never
  // throw away changes you've made
  const formIsBlank = name.trim() === '' && exerciseIds.length === 0
  const showStarters = starters.length > 0 && (formIsBlank || starters.some((template) => matchesStarter(template, name, exerciseIds)))

  function startFrom(template: StarterTemplate) {
    setName(starterName(template.name))
    setExerciseIds(template.exercises.map((exercise) => exercise.exerciseId))
    // The template's cover comes too, unless you've already picked one of your own
    setCover((current) => (current === null || starters.some((other) => other.cover === current) ? (template.cover ?? current) : current))
  }

  // Moves an exercise to another place, by dragging its grip or with the arrows. It's saved with the form.
  function move(from: number, to: number) {
    setExerciseIds((current) => moveItem(current, from, to))
  }

  function remove(index: number) {
    setExerciseIds((current) => current.filter((_, position) => position !== index))
  }

  function addExercises(ids: number[]) {
    setExerciseIds((current) => [...current, ...ids.filter((id) => !current.includes(id))])
    setPicking(false)
  }

  // A new exercise of your own goes to the top of the list, where your own ones are
  function handleCreated(exercise: Exercise) {
    setExercises((current) => [exercise, ...(current ?? [])])
  }

  // The dialog saved an exercise's details or step: show the new version everywhere
  function handleExerciseSaved(saved: Exercise) {
    setExercises((current) => (current ?? []).map((exercise) => (exercise.id === saved.id ? saved : exercise)))
    setDetails(null)
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setBusy('saving')
    try {
      // A new workout sends a cover only if it has one; an edit sends '' to take one away
      const input = { name: name.trim(), exerciseIds, cover: cover ?? (workoutId === null ? undefined : '') }
      if (workoutId === null) {
        await createWorkout(input)
      } else {
        await updateWorkout(workoutId, input)
      }
      navigate('/dashboard/workouts')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setBusy(null)
    }
  }

  async function handleDelete() {
    if (workoutId === null) return
    setError(null)
    setBusy('deleting')
    try {
      await deleteWorkout(workoutId)
      navigate('/dashboard/workouts')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setBusy(null)
      setConfirmDelete(false)
    }
  }

  return (
    <div className="space-y-8">
      <meta name="robots" content="noindex" />
      <BackLink to="/dashboard/workouts">{t('tracker.edit.back')}</BackLink>
      <PageHeader title={isNew ? t('tracker.edit.newTitle') : t('tracker.edit.editTitle')} />

      {loadError && (
        <p role="alert" className={formError}>
          {loadError}
        </p>
      )}

      {!exercises && !loadError && (
        <div aria-live="polite" className="text-slate-500 dark:text-slate-400">
          <p>{t('tracker.edit.loading')}</p>
          <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
        </div>
      )}

      {exercises && (
        <form onSubmit={handleSave} className={`${tile} max-w-2xl space-y-6 p-4 sm:p-6`}>
          {showStarters && (
            <div>
              <p id="start-from" className={fieldLabel}>
                {t('tracker.edit.startFrom')}
              </p>
              <div role="group" aria-labelledby="start-from" aria-describedby="start-from-hint" className="mt-2 flex flex-wrap gap-2">
                {starters.map((template) => {
                  const chosen = matchesStarter(template, name, exerciseIds)
                  return (
                    <button
                      key={template.name}
                      type="button"
                      aria-pressed={chosen}
                      onClick={() => startFrom(template)}
                      className={`${choiceButton} ${chosen ? choiceChosen : choiceIdle}`}
                    >
                      {starterName(template.name)}
                    </button>
                  )
                })}
              </div>
              <p id="start-from-hint" className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                {t('tracker.edit.startFromHint')}
              </p>
            </div>
          )}

          <div>
            <label htmlFor="workout-name" className={fieldLabel}>
              {t('tracker.edit.name')}
            </label>
            <input
              id="workout-name"
              type="text"
              required
              maxLength={60}
              autoComplete="off"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={t('tracker.edit.namePlaceholder')}
              className={textInput}
            />
          </div>

          <div>
            <p id="workout-cover" className={fieldLabel}>
              {t('tracker.edit.cover')}
            </p>
            <button
              type="button"
              aria-labelledby="workout-cover workout-cover-name"
              aria-describedby="workout-cover-hint"
              onClick={() => setChoosingCover(true)}
              className="mt-2 flex w-full max-w-sm items-center gap-3 rounded-2xl border border-slate-200 bg-white p-2 pr-4 text-left transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:bg-slate-800"
            >
              <CoverArt cover={cover} className="h-16 w-24 shrink-0 rounded-xl" />
              <span className="min-w-0 flex-1">
                <span id="workout-cover-name" className="block font-medium text-slate-900 dark:text-white">
                  {isWorkoutCover(cover) ? t(`tracker.covers.${cover}`) : cover === null ? t('tracker.covers.none') : cover}
                </span>
                <span className="block text-sm text-accent-700 dark:text-accent-400">
                  {cover === null ? t('tracker.edit.coverChoose') : t('tracker.edit.coverChange')}
                </span>
              </span>
            </button>
            <p id="workout-cover-hint" className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              {t('tracker.edit.coverHint')}
            </p>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-3">
              <SectionHeading>{t('tracker.edit.exercises')}</SectionHeading>
              <span className="text-sm text-slate-500 dark:text-slate-400">
                {t('tracker.workouts.exerciseCount', { count: exerciseIds.length })}
              </span>
            </div>

            {exerciseIds.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{t('tracker.edit.noExercises')}</p>
            ) : (
              <ol ref={listRef} className={`mt-3 divide-y divide-slate-200 dark:divide-slate-800 ${drag ? 'select-none' : ''}`}>
                {exerciseIds.map((exerciseId, index) => {
                  const exercise = exerciseById.get(exerciseId)
                  if (!exercise) return null
                  return (
                    <li
                      key={exerciseId}
                      {...itemProps(index)}
                      className={`flex items-center gap-1 py-1.5 ${
                        drag?.from === index
                          ? 'relative z-10 rounded-xl bg-white shadow-lg ring-2 ring-accent-600/40 dark:bg-slate-900 dark:ring-accent-400/40'
                          : drag
                            ? 'transition-[translate] duration-150'
                            : ''
                      }`}
                    >
                      <DragGrip {...gripProps(index)} />
                      {/* The number is only for the eye; on a phone the grip marks the row and the name needs the room */}
                      <span
                        aria-hidden="true"
                        className="mr-1 flex size-7 max-sm:hidden shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {index + 1}
                      </span>
                      {/* Tapping the name opens the exercise's details and weight step */}
                      <button
                        type="button"
                        aria-label={t('tracker.edit.details', { name: exerciseName(exercise.id, exercise.name) })}
                        onClick={() => setDetails(exercise)}
                        className="min-w-0 flex-1 rounded-lg px-2 py-1.5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <span className="block font-medium text-slate-900 dark:text-white">{exerciseName(exercise.id, exercise.name)}</span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400">
                          {describeExercise(t, exercise)} · {t('tracker.stepValue', { value: formatKg(exercise.weightStep) })}
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={t('tracker.edit.moveUp', { name: exerciseName(exercise.id, exercise.name) })}
                        disabled={index === 0}
                        onClick={() => move(index, index - 1)}
                        className={rowIconButton}
                      >
                        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m5 12 7-7 7 7" />
                          <path d="M12 19V5" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        aria-label={t('tracker.edit.moveDown', { name: exerciseName(exercise.id, exercise.name) })}
                        disabled={index === exerciseIds.length - 1}
                        onClick={() => move(index, index + 1)}
                        className={rowIconButton}
                      >
                        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 5v14" />
                          <path d="m19 12-7 7-7-7" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        aria-label={t('tracker.edit.remove', { name: exerciseName(exercise.id, exercise.name) })}
                        onClick={() => remove(index)}
                        className={rowIconButton}
                      >
                        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                          <path d="M18 6 6 18" />
                          <path d="m6 6 12 12" />
                        </svg>
                      </button>
                    </li>
                  )
                })}
              </ol>
            )}

            <button type="button" onClick={() => setPicking(true)} className={`${secondaryButton} mt-3`}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M5 12h14" />
                <path d="M12 5v14" />
              </svg>
              {t('tracker.edit.addExercises')}
            </button>
          </div>

          {error && (
            <p role="alert" className={formError}>
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={!canSave} className={accentButton}>
              {busy === 'saving' ? t('tracker.edit.saving') : t('tracker.edit.save')}
            </button>
            <Link to="/dashboard/workouts" className={secondaryButton}>
              {t('tracker.edit.cancel')}
            </Link>
          </div>

          {workout && (
            <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
              {confirmDelete ? (
                <div>
                  <p className="text-sm text-slate-900 dark:text-white">
                    {t('tracker.edit.deleteConfirm', { name: workout.name })}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <button type="button" onClick={handleDelete} disabled={busy !== null} className={dangerButton}>
                      {busy === 'deleting' ? t('tracker.edit.deleting') : t('tracker.edit.deleteYes')}
                    </button>
                    {/* autoFocus: keeping the workout is the safe choice to land on */}
                    <button type="button" autoFocus onClick={() => setConfirmDelete(false)} className={secondaryButton}>
                      {t('tracker.edit.deleteNo')}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex min-h-11 items-center text-sm font-medium text-red-700 hover:underline dark:text-red-400"
                >
                  {t('tracker.edit.delete')}
                </button>
              )}
            </div>
          )}
        </form>
      )}

      {/* The dialogs sit outside the form, because a form can't contain another form */}
      {picking && exercises && (
        <ExercisePicker
          exercises={exercises}
          alreadyIn={exerciseIds}
          onAdd={addExercises}
          onCreated={handleCreated}
          onClose={() => setPicking(false)}
        />
      )}
      {choosingCover && (
        <CoverPicker
          cover={cover}
          onPick={(picked) => {
            setCover(picked)
            setChoosingCover(false)
          }}
          onClose={() => setChoosingCover(false)}
        />
      )}
      {details && (
        <ExerciseDialog exercise={details} onSaved={handleExerciseSaved} onClose={() => setDetails(null)} />
      )}
    </div>
  )
}
