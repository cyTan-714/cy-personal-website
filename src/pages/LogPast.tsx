import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router'
import BackLink from '../components/BackLink'
import { accentButton, secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import ExerciseCard from '../components/tracker/ExerciseCard'
import ExercisePicker from '../components/tracker/ExercisePicker'
import PastWhen from '../components/tracker/PastWhen'
import { usePageMeta } from '../hooks/usePageMeta'
import {
  MAX_EXERCISES,
  clearPending,
  fillFromDraft,
  fromExercise,
  loadPending,
  savePending,
  type PastTimes,
  type PendingExercise,
  type PendingSession,
} from '../lib/pendingSession'
import { getDraft, getExercises, type Exercise } from '../lib/tracker'

// Adding a session you've already done: when it was first, then its sets, filled in from the
// sessions before that day. The length is optional; without it the session has no length.
export default function LogPast() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  usePageMeta({ title: t('tracker.log.pastTitle') })
  const [session, setSession] = useState(() => loadPending())
  const [editingTimes, setEditingTimes] = useState(false)
  const [exercises, setExercises] = useState<Exercise[] | null>(null) // for the picker, loaded when it opens
  const [picking, setPicking] = useState(false)
  const [pickError, setPickError] = useState<string | null>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  if (!session || session.mode !== 'past' || session.workoutId === null) {
    return <Navigate to="/dashboard/log" replace />
  }
  const workoutId = session.workoutId

  // Every change goes to the screen and to this device's storage at once
  function update(next: PendingSession) {
    const current = { ...next, reviewing: false }
    setSession(current)
    savePending(current)
  }

  // The times from "When was it?". Changing them later keeps the sets you've typed; the first
  // time, the sets are filled in from the last session before this one. An error (say, the
  // server can't be reached) goes back to the form, which shows it.
  async function saveTimes(current: PendingSession, times: PastTimes, startedAt: string, endedAt: string | null) {
    const timed = { ...current, startedAt, endedAt, past: times }
    if (current.exercises.length > 0) {
      update(timed)
      return
    }
    update(fillFromDraft(timed, await getDraft(workoutId, startedAt)))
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

      <PastWhen
        past={session.past}
        startedAt={session.startedAt}
        endedAt={session.endedAt}
        editing={editingTimes}
        onEditingChange={setEditingTimes}
        hasContent={session.exercises.length > 0}
        busyText={`${t('tracker.log.loadingLastTime')} ${t('auth.wakeNote')}`}
        onSave={(times, startedAt, endedAt) => saveTimes(session, times, startedAt, endedAt)}
      />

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
