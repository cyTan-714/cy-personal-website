import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router'
import BackLink from '../components/BackLink'
import { accentButton, secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import ExerciseCard from '../components/tracker/ExerciseCard'
import ExercisePicker from '../components/tracker/ExercisePicker'
import { usePageMeta } from '../hooks/usePageMeta'
import {
  MAX_EXERCISES,
  clearPending,
  fromExercise,
  loadPending,
  savePending,
  sessionTotals,
  type PendingExercise,
  type PendingSession,
} from '../lib/pendingSession'
import { formatClock, formatTime, formatVolume, getExercises, type Exercise } from '../lib/tracker'

// Longer than this, the timer was left running: the session is saved without a length
const MAX_LENGTH_MS = 12 * 60 * 60 * 1000

// Logging a session as you train: a running clock, sets to tick off, and a rest countdown
export default function LogLive() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  usePageMeta({ title: t('tracker.log.liveTitle') })
  // The session comes from this device's storage, where the start page put it
  const [session, setSession] = useState(() => loadPending())
  const [now, setNow] = useState(() => Date.now())
  const [exercises, setExercises] = useState<Exercise[] | null>(null) // for the picker, loaded when it opens
  const [picking, setPicking] = useState(false)
  const [pickError, setPickError] = useState<string | null>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  // The clock and the rest countdown move on once a second
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  // No live session here (saved, discarded, or never started): back to the start page
  if (!session || session.mode !== 'live' || session.startedAt === null) {
    return <Navigate to="/dashboard/log" replace />
  }
  const startedAt = session.startedAt
  const elapsed = Math.max(0, Math.floor((now - Date.parse(startedAt)) / 1000))
  const restLeft = session.restEndsAt === null ? null : Math.max(0, Math.ceil((session.restEndsAt - now) / 1000))
  const totals = sessionTotals(session)

  // Every change goes to the screen and to this device's storage at once. Changing anything
  // means you're still training, so a Finish from before no longer counts.
  function update(next: PendingSession) {
    const current = { ...next, reviewing: false, endedAt: null }
    setSession(current)
    savePending(current)
  }

  function changeExercise(current: PendingSession, index: number, exercise: PendingExercise, setDoneAt?: number) {
    // Ticking a set off starts the rest countdown, when the rest timer is on
    const restEndsAt =
      setDoneAt !== undefined && current.restSeconds !== null ? setDoneAt + current.restSeconds * 1000 : current.restEndsAt
    const exercisesNow = current.exercises.map((item, position) => (position === index ? exercise : item))
    update({ ...current, exercises: exercisesNow, restEndsAt })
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

  // Stops the clock and opens the wrap-up screen. The session stays on this device until it's saved.
  function finish(current: PendingSession) {
    const ended = Date.now()
    const tooLong = ended - Date.parse(startedAt) > MAX_LENGTH_MS
    const finished = { ...current, endedAt: tooLong ? null : new Date(ended).toISOString(), restEndsAt: null, reviewing: true }
    setSession(finished)
    savePending(finished)
    navigate('/dashboard/log/finish')
  }

  function discard() {
    clearPending()
    navigate('/dashboard/log')
  }

  return (
    <div className="space-y-6">
      <meta name="robots" content="noindex" />
      <BackLink to="/dashboard/log">{t('tracker.log.back')}</BackLink>

      <div className="flex max-w-2xl flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl leading-tight font-semibold tracking-tight text-slate-900 md:text-4xl dark:text-white">
            {session.title}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-slate-500 dark:text-slate-400">
            <span aria-hidden="true" className="size-2 rounded-full bg-accent-500" />
            {/* The clock changes every second, so screen readers aren't told about it */}
            <span className="font-display text-base font-semibold text-slate-900 tabular-nums dark:text-white">
              {formatClock(elapsed)}
            </span>
            <span>· {t('tracker.log.startedAt', { time: formatTime(startedAt) })}</span>
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t('tracker.log.liveTotals', { count: totals.sets, volume: formatVolume(totals.volumeKg) })}
          </p>
        </div>
        <button type="button" onClick={() => finish(session)} className={accentButton}>
          {t('tracker.log.finish')}
        </button>
      </div>
      <p className="-mt-3 max-w-2xl text-xs text-slate-500 dark:text-slate-400">{t('tracker.log.keptOnDevice')}</p>

      {/* The rest countdown stays in view while you scroll: under the navbar, or at the top of a
          phone's screen, where this page hides the navbar */}
      {restLeft !== null && (
        <div className="sticky top-3 z-20 sm:top-20 flex max-w-2xl items-center justify-between gap-3 rounded-2xl bg-slate-900 py-2 pr-2 pl-5 text-white shadow-lg dark:bg-white dark:text-slate-900">
          <span className="font-display text-lg font-semibold tabular-nums">
            {restLeft > 0 ? t('tracker.log.resting', { time: formatClock(restLeft) }) : t('tracker.log.restOver')}
          </span>
          <button
            type="button"
            onClick={() => update({ ...session, restEndsAt: null })}
            className="min-h-11 rounded-xl px-4 text-sm font-semibold hover:bg-white/10 dark:hover:bg-slate-900/10"
          >
            {restLeft > 0 ? t('tracker.log.skipRest') : t('tracker.log.dismissRest')}
          </button>
        </div>
      )}
      {/* Screen readers hear when the rest is over, not every second of the countdown */}
      <p aria-live="polite" className="sr-only">
        {restLeft === 0 ? t('tracker.log.restOver') : ''}
      </p>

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
            mode="live"
            open={index === session.openIndex}
            onOpen={() => update({ ...session, openIndex: index })}
            onChange={(changed, setDoneAt) => changeExercise(session, index, changed, setDoneAt)}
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
        <button type="button" onClick={() => finish(session)} className={accentButton}>
          {t('tracker.log.finish')}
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
