import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router'
import BackLink from '../components/BackLink'
import { accentButton, secondaryButton } from '../components/buttonStyles'
import { fieldHint, fieldLabel, formError, textInput } from '../components/formStyles'
import { plainTile } from '../components/layoutStyles'
import ExerciseCard from '../components/tracker/ExerciseCard'
import ExercisePicker from '../components/tracker/ExercisePicker'
import { usePageMeta } from '../hooks/usePageMeta'
import {
  MAX_EXERCISES,
  clearPending,
  fillFromDraft,
  fromExercise,
  loadPending,
  readPastTimes,
  savePending,
  today,
  type PastTimes,
  type PendingExercise,
  type PendingSession,
} from '../lib/pendingSession'
import {
  formatDay,
  formatMinutes,
  formatTime,
  getDraft,
  getExercises,
  minutesBetween,
  type Exercise,
} from '../lib/tracker'

// Adding a session you've already done: when it was first, then its sets, filled in from the
// sessions before that day. The length is optional; without it the session has no length.
export default function LogPast() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  usePageMeta({ title: t('tracker.log.pastTitle') })
  const [session, setSession] = useState(() => loadPending())
  // The day, time and length as you type them; they only go into the session on Next
  const [times, setTimes] = useState<PastTimes>(() => session?.past ?? { date: today(), time: '', minutes: '' })
  const [editingTimes, setEditingTimes] = useState(false)
  const [timesError, setTimesError] = useState<string | null>(null)
  const [loadingDraft, setLoadingDraft] = useState(false)
  const [exercises, setExercises] = useState<Exercise[] | null>(null) // for the picker, loaded when it opens
  const [picking, setPicking] = useState(false)
  const [pickError, setPickError] = useState<string | null>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  if (!session || session.mode !== 'past' || session.workoutId === null) {
    return <Navigate to="/dashboard/log" replace />
  }
  const workoutId = session.workoutId
  const askingTimes = session.startedAt === null || editingTimes

  // Every change goes to the screen and to this device's storage at once
  function update(next: PendingSession) {
    const current = { ...next, reviewing: false }
    setSession(current)
    savePending(current)
  }

  async function submitTimes(event: FormEvent<HTMLFormElement>, current: PendingSession) {
    event.preventDefault()
    const result = readPastTimes(times, Date.now())
    if (!result.ok) {
      setTimesError(result.problem)
      return
    }
    setTimesError(null)
    const timed = { ...current, startedAt: result.startedAt, endedAt: result.endedAt, past: times }

    // Changing the time later keeps the sets you've typed
    if (current.exercises.length > 0) {
      update(timed)
      setEditingTimes(false)
      return
    }

    // The first time, the sets are filled in from the last session before this one
    setLoadingDraft(true)
    try {
      update(fillFromDraft(timed, await getDraft(workoutId, result.startedAt)))
      setEditingTimes(false)
    } catch (err) {
      setTimesError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoadingDraft(false)
    }
  }

  function changeExercise(current: PendingSession, index: number, exercise: PendingExercise) {
    update({ ...current, exercises: current.exercises.map((item, position) => (position === index ? exercise : item)) })
  }

  function removeExercise(current: PendingSession, index: number) {
    const remaining = current.exercises.filter((_, position) => position !== index)
    update({ ...current, exercises: remaining, openIndex: Math.max(0, Math.min(current.openIndex, remaining.length - 1)) })
  }

  function openPicker() {
    setPickError(null)
    setPicking(true)
    if (!exercises) {
      getExercises()
        .then(setExercises)
        .catch((err: unknown) => {
          setPickError(err instanceof Error ? err.message : String(err))
          setPicking(false)
        })
    }
  }

  function addExercises(current: PendingSession, ids: number[]) {
    const added = ids
      .map((id) => exercises?.find((exercise) => exercise.id === id))
      .filter((exercise): exercise is Exercise => exercise !== undefined)
      .map(fromExercise)
      .slice(0, MAX_EXERCISES - current.exercises.length)
    update({ ...current, exercises: [...current.exercises, ...added], openIndex: current.exercises.length })
    setPicking(false)
  }

  function review(current: PendingSession) {
    const reviewing = { ...current, reviewing: true }
    setSession(reviewing)
    savePending(reviewing)
    navigate('/dashboard/log/finish')
  }

  function discard() {
    clearPending()
    navigate('/dashboard/log')
  }

  // "Thu, Dec 3 · 7:30 AM · 52 min", or "… · length not recorded"
  function whenLine(startedAt: string, endedAt: string | null) {
    const length = endedAt ? formatMinutes(minutesBetween(startedAt, endedAt)) : t('tracker.log.noLength')
    return `${formatDay(startedAt)} · ${formatTime(startedAt)} · ${length}`
  }

  return (
    <div className="space-y-6">
      <meta name="robots" content="noindex" />
      <BackLink to="/dashboard/log">{t('tracker.log.back')}</BackLink>

      <header className="max-w-2xl">
        <p className="text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">
          {t('tracker.log.pastEyebrow')}
        </p>
        <h1 className="mt-2 text-3xl leading-tight font-semibold tracking-tight text-slate-900 md:text-4xl dark:text-white">
          {session.title}
        </h1>
      </header>

      {askingTimes ? (
        <form onSubmit={(event) => submitTimes(event, session)} noValidate className={`${plainTile} max-w-2xl space-y-5 p-5 sm:p-6`}>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{t('tracker.log.whenTitle')}</h2>
          <div className="grid gap-5 sm:grid-cols-3">
            <div>
              <label htmlFor="past-date" className={fieldLabel}>
                {t('tracker.log.day')}
              </label>
              <input
                id="past-date"
                type="date"
                required
                min="2020-01-01"
                max={today()}
                value={times.date}
                onChange={(event) => setTimes({ ...times, date: event.target.value })}
                className={textInput}
              />
            </div>
            <div>
              <label htmlFor="past-time" className={fieldLabel}>
                {t('tracker.log.started')}
              </label>
              <input
                id="past-time"
                type="time"
                required
                value={times.time}
                onChange={(event) => setTimes({ ...times, time: event.target.value })}
                className={textInput}
              />
            </div>
            <div>
              <label htmlFor="past-minutes" className={fieldLabel}>
                {t('tracker.log.took')}{' '}
                <span className="font-normal text-slate-500 dark:text-slate-400">{t('tracker.log.optional')}</span>
              </label>
              <div className="relative">
                <input
                  id="past-minutes"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  aria-describedby="past-minutes-hint"
                  value={times.minutes}
                  onChange={(event) => setTimes({ ...times, minutes: event.target.value })}
                  className={`${textInput} pr-14`}
                />
                <span aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3.5 mt-0.75 -translate-y-1/2 text-sm text-slate-500 dark:text-slate-400">
                  {t('tracker.log.min')}
                </span>
              </div>
            </div>
          </div>
          <p id="past-minutes-hint" className={fieldHint}>
            {t('tracker.log.tookHint')}
          </p>

          {timesError && (
            <p role="alert" className={formError}>
              {timesError}
            </p>
          )}
          {loadingDraft && (
            <p aria-live="polite" className="text-sm text-slate-500 dark:text-slate-400">
              {t('tracker.log.loadingLastTime')} {t('auth.wakeNote')}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={loadingDraft} className={accentButton}>
              {session.exercises.length > 0 ? t('tracker.log.saveTimes') : t('tracker.log.next')}
            </button>
            {editingTimes && (
              <button
                type="button"
                onClick={() => {
                  setTimes(session.past ?? times)
                  setTimesError(null)
                  setEditingTimes(false)
                }}
                className={secondaryButton}
              >
                {t('tracker.log.cancel')}
              </button>
            )}
          </div>
        </form>
      ) : (
        session.startedAt && (
          <div className={`${plainTile} flex max-w-2xl flex-wrap items-center justify-between gap-3 py-3 pr-3 pl-5`}>
            <p className="text-sm">
              <span className="sr-only">{t('tracker.log.whenTitle')} </span>
              <span className="font-medium text-slate-900 dark:text-white">{whenLine(session.startedAt, session.endedAt)}</span>
            </p>
            <button type="button" onClick={() => setEditingTimes(true)} className={secondaryButton}>
              {t('tracker.log.changeTimes')}
            </button>
          </div>
        )
      )}

      {session.startedAt && !editingTimes && (
        <>
          <div className="max-w-2xl space-y-3">
            {session.exercises.length === 0 && (
              <p className="text-slate-500 dark:text-slate-400">{t('tracker.log.noExercises')}</p>
            )}
            {session.exercises.map((exercise, index) => (
              <ExerciseCard
                key={exercise.exerciseId}
                exercise={exercise}
                number={index + 1}
                total={session.exercises.length}
                mode="past"
                open={index === session.openIndex}
                onOpen={() => update({ ...session, openIndex: index })}
                onChange={(changed) => changeExercise(session, index, changed)}
                onRemove={() => removeExercise(session, index)}
                onNext={
                  index < session.exercises.length - 1 ? () => update({ ...session, openIndex: index + 1 }) : undefined
                }
              />
            ))}

            {session.exercises.length < MAX_EXERCISES && (
              <button type="button" onClick={openPicker} className={`${secondaryButton} w-full justify-center border-dashed`}>
                {picking && !exercises ? t('tracker.log.loadingExercises') : t('tracker.log.addExercise')}
              </button>
            )}
            {pickError && (
              <p role="alert" className={formError}>
                {pickError}
              </p>
            )}
          </div>

          <div className="flex max-w-2xl flex-wrap items-center gap-3 border-t border-slate-200 pt-6 dark:border-slate-800">
            <button type="button" onClick={() => review(session)} className={accentButton}>
              {t('tracker.log.review')}
            </button>
            {confirmDiscard ? (
              <>
                <span className="text-sm text-slate-900 dark:text-white">{t('tracker.log.discardConfirm')}</span>
                <button type="button" onClick={discard} className={secondaryButton}>
                  {t('tracker.log.discardYes')}
                </button>
                <button type="button" autoFocus onClick={() => setConfirmDiscard(false)} className={secondaryButton}>
                  {t('tracker.log.discardNo')}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDiscard(true)}
                className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-red-700 hover:underline dark:text-red-400"
              >
                {t('tracker.log.discard')}
              </button>
            )}
          </div>
        </>
      )}

      {picking && exercises && (
        <ExercisePicker
          exercises={exercises}
          alreadyIn={session.exercises.map((exercise) => exercise.exerciseId)}
          alreadyInLabel={t('tracker.log.alreadyInSession')}
          onAdd={(ids) => addExercises(session, ids)}
          onCreated={(exercise) => setExercises((current) => [exercise, ...(current ?? [])])}
          onClose={() => setPicking(false)}
        />
      )}
    </div>
  )
}
