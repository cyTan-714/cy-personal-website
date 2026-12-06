import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router'
import { accentButton, secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import ExerciseList from '../components/tracker/ExerciseList'
import ExercisePicker from '../components/tracker/ExercisePicker'
import LiveExercise from '../components/tracker/LiveExercise'
import LogHeader from '../components/tracker/LogHeader'
import RestBar from '../components/tracker/RestBar'
import { usePageMeta } from '../hooks/usePageMeta'
import { allSetsDone, nextExerciseIndex, setProgress } from '../lib/liveLog'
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

// Logging a gym session as you train, one set at a time: the exercise you're on, the rest of the
// session to jump between, and a rest countdown after each set. Everything is kept on this device
// as you go (see pendingSession.ts), so the back arrow can leave it running.
export default function LogLive() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  usePageMeta({ title: t('tracker.log.liveTitle') })
  // The session comes from this device's storage, where the start sheet put it
  const [session, setSession] = useState(() => loadPending())
  const [now, setNow] = useState(() => Date.now())
  const [exercises, setExercises] = useState<Exercise[] | null>(null) // for the picker, loaded when it opens
  const [picking, setPicking] = useState(false)
  const [pickError, setPickError] = useState<string | null>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [jumped, setJumped] = useState(false) // you've moved to another exercise since the page opened

  // The clock and the rest countdown move on once a second
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  // No live gym session here (saved, discarded, or never started): back to the start page
  if (!session || session.mode !== 'live' || session.type !== 'gym' || session.startedAt === null) {
    return <Navigate to="/dashboard/log" replace />
  }
  const startedAt = session.startedAt
  const elapsed = Math.max(0, Math.floor((now - Date.parse(startedAt)) / 1000))
  const totals = sessionTotals(session)
  const allSets = session.exercises.reduce((sum, exercise) => sum + exercise.sets.length, 0)
  const openIndex = Math.min(Math.max(session.openIndex, 0), session.exercises.length - 1)
  const open: PendingExercise | undefined = session.exercises[openIndex]
  const nextIndex = open ? nextExerciseIndex(session, openIndex) : null
  const nextName = nextIndex === null ? null : session.exercises[nextIndex].name

  // Every change goes to the screen and to this device's storage at once. Changing anything
  // means you're still training, so a Finish from before no longer counts.
  function update(next: PendingSession) {
    const current = { ...next, reviewing: false, endedAt: null }
    setSession(current)
    savePending(current)
  }

  function changeExercise(current: PendingSession, index: number, exercise: PendingExercise, setDoneAt?: number) {
    // Ticking a set off starts the rest countdown, when the rest timer is on
    const resting = setDoneAt !== undefined && current.restSeconds !== null
    const exercisesNow = current.exercises.map((item, position) => (position === index ? exercise : item))
    update({
      ...current,
      exercises: exercisesNow,
      restEndsAt: resting ? setDoneAt + (current.restSeconds ?? 0) * 1000 : current.restEndsAt,
      restLength: resting ? current.restSeconds : current.restLength,
    })
  }

  function jumpTo(current: PendingSession, index: number) {
    setJumped(true)
    update({ ...current, openIndex: index })
  }

  function removeExercise(current: PendingSession, index: number) {
    const remaining = current.exercises.filter((_, position) => position !== index)
    update({ ...current, exercises: remaining, openIndex: Math.max(0, Math.min(current.openIndex, remaining.length - 1)) })
  }

  // −15s and +15s. Less never goes below now (that's the end of the rest); more makes the whole rest
  // longer too, so the bar along the top keeps its pace.
  function adjustRest(current: PendingSession, seconds: number) {
    if (current.restEndsAt === null) return
    const length = current.restLength ?? current.restSeconds ?? 0
    update({
      ...current,
      restEndsAt: Math.max(Date.now(), current.restEndsAt + seconds * 1000),
      restLength: seconds > 0 ? length + seconds : length,
    })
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

  // Added exercises go at the end, and the first of them opens
  function addExercises(current: PendingSession, ids: number[]) {
    const added = ids
      .map((id) => exercises?.find((exercise) => exercise.id === id))
      .filter((exercise): exercise is Exercise => exercise !== undefined)
      .map(fromExercise)
      .slice(0, MAX_EXERCISES - current.exercises.length)
    if (added.length > 0) setJumped(true)
    update({
      ...current,
      exercises: [...current.exercises, ...added],
      openIndex: added.length > 0 ? current.exercises.length : current.openIndex,
    })
    setPicking(false)
  }

  // Stops the clock and opens the wrap-up screen. The session stays on this device until it's saved.
  function finish(current: PendingSession) {
    const ended = Date.now()
    const tooLong = ended - Date.parse(startedAt) > MAX_LENGTH_MS
    const finished = {
      ...current,
      endedAt: tooLong ? null : new Date(ended).toISOString(),
      restEndsAt: null,
      restLength: null,
      reviewing: true,
    }
    setSession(finished)
    savePending(finished)
    navigate('/dashboard/log/finish')
  }

  function discard() {
    clearPending()
    navigate('/dashboard/log')
  }

  const restEndsAt = session.restEndsAt
  const restOver = restEndsAt !== null && restEndsAt <= now
  const setsLine = t('tracker.log.setsOf', { done: totals.sets, count: allSets })
  const addLabel = session.exercises.length >= MAX_EXERCISES ? null : picking && !exercises ? t('tracker.log.loadingExercises') : t('tracker.log.addAnExercise')

  // On phones the extra bottom padding keeps the end of the page clear of the rest countdown
  return (
    <div className={restEndsAt !== null ? 'pb-24' : undefined}>
      <meta name="robots" content="noindex" />
      <LogHeader
        backTo="/dashboard"
        backLabel={t('tracker.log.backHome')}
        title={session.title}
        subtitle={
          <>
            <span aria-hidden="true" className="mr-1.5 inline-block size-1.5 rounded-full bg-accent-500 align-[1px]" />
            {/* The clock changes every second, so it isn't announced */}
            {t('tracker.log.liveSubtitle', { clock: formatClock(elapsed), time: formatTime(startedAt) })}
          </>
        }
        action={
          <button type="button" onClick={() => finish(session)} className={`${accentButton} shrink-0`}>
            {t('tracker.log.finish')}
          </button>
        }
      />

      <div className="max-w-2xl">
        {open ? (
          <div className="mt-3 sm:mt-6">
            <p className="flex items-baseline justify-between gap-2 text-[13px]">
              <span className="text-slate-500 dark:text-slate-400">
                {t('tracker.log.exerciseOf', { number: openIndex + 1, total: session.exercises.length })}
              </span>
              <span className="font-medium text-slate-900 dark:text-white">
                {totals.volumeKg > 0 ? `${setsLine} · ${formatVolume(totals.volumeKg)}` : setsLine}
              </span>
            </p>
            {/* One segment per exercise, filling as its sets are done; the open one is tinted */}
            <div
              aria-hidden="true"
              className="mt-1.5 grid gap-1"
              style={{ gridTemplateColumns: `repeat(${session.exercises.length}, minmax(0, 1fr))` }}
            >
              {session.exercises.map((exercise, index) => (
                <span
                  key={exercise.exerciseId}
                  className={`h-1 overflow-hidden rounded-full ${index === openIndex ? 'bg-accent-100 dark:bg-accent-950' : 'bg-slate-200 dark:bg-slate-800'}`}
                >
                  <span className="block h-1 rounded-full bg-accent-600 dark:bg-accent-400" style={{ width: `${setProgress(exercise) * 100}%` }} />
                </span>
              ))}
            </div>

            <LiveExercise
              key={open.exerciseId}
              exercise={open}
              nextName={nextName}
              focusOnOpen={jumped}
              onChange={(changed, setDoneAt) => changeExercise(session, openIndex, changed, setDoneAt)}
              onRemove={() => removeExercise(session, openIndex)}
              onNext={() => nextIndex !== null && jumpTo(session, nextIndex)}
              onFinish={() => finish(session)}
            />
          </div>
        ) : (
          <p className="mt-6 text-slate-500 dark:text-slate-400">{t('tracker.log.noExercises')}</p>
        )}

        <ExerciseList
          exercises={session.exercises}
          mode="live"
          openIndex={openIndex}
          onOpen={(index) => jumpTo(session, index)}
          addLabel={addLabel}
          onAdd={openPicker}
        />
        {pickError && (
          <p role="alert" className={`${formError} mt-2`}>
            {pickError}
          </p>
        )}

        <div className="mt-6 border-t border-slate-200 pt-3 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t('tracker.log.keptOnDevice')}</p>
          {confirmDiscard ? (
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <span className="text-sm text-slate-900 dark:text-white">{t('tracker.log.discardConfirm')}</span>
              <button type="button" onClick={discard} className={secondaryButton}>
                {t('tracker.log.discardYes')}
              </button>
              <button type="button" autoFocus onClick={() => setConfirmDiscard(false)} className={secondaryButton}>
                {t('tracker.log.discardNo')}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDiscard(true)}
              className="-ml-2 inline-flex min-h-11 items-center px-2 text-sm font-medium text-red-700 hover:underline dark:text-red-400"
            >
              {t('tracker.log.discard')}
            </button>
          )}
        </div>
      </div>

      {restEndsAt !== null && (
        <RestBar
          endsAt={restEndsAt}
          length={session.restLength ?? session.restSeconds ?? 0}
          now={now}
          overLabel={
            open && allSetsDone(open) && nextName ? t('tracker.log.restOverNext', { name: nextName }) : t('tracker.log.restOver')
          }
          onAdjust={(seconds) => adjustRest(session, seconds)}
          onClose={() => update({ ...session, restEndsAt: null, restLength: null })}
        />
      )}
      {/* Screen readers hear when the rest is over, not every second of the countdown */}
      <p aria-live="polite" className="sr-only">
        {restOver ? t('tracker.log.restOver') : ''}
      </p>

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
