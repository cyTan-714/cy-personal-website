import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router'
import { formError } from '../components/formStyles'
import ExerciseList from '../components/tracker/ExerciseList'
import ExercisePicker from '../components/tracker/ExercisePicker'
import LogFooter from '../components/tracker/LogFooter'
import LogHeader from '../components/tracker/LogHeader'
import PastExercise from '../components/tracker/PastExercise'
import SessionEnd from '../components/tracker/SessionEnd'
import WhenCard from '../components/tracker/WhenCard'
import { bigAccentButton } from '../components/tracker/trackerStyles'
import { usePageMeta } from '../hooks/usePageMeta'
import {
  MAX_EXERCISES,
  clearPending,
  counts,
  fillFromDraft,
  fromExercise,
  loadPending,
  savePending,
  withPastTimes,
  type PastTimes,
  type PendingExercise,
  type PendingSession,
} from '../lib/pendingSession'
import { formatDay, getDraft, getExercises, type Exercise } from '../lib/tracker'

// Adding a gym session you've already done: when it was first, then its sets, filled in from the
// sessions before that time, one exercise open at a time. The length is optional.
export default function LogPast() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  usePageMeta({ title: t('tracker.log.pastTitle') })
  const [session, setSession] = useState(() => loadPending())
  const [exercises, setExercises] = useState<Exercise[] | null>(null) // for the picker, loaded when it opens
  const [picking, setPicking] = useState(false)
  const [pickError, setPickError] = useState<string | null>(null)
  const [jumped, setJumped] = useState(false) // you've moved to another exercise since the page opened

  if (!session || session.mode !== 'past' || session.type !== 'gym' || session.workoutId === null) {
    return <Navigate to="/dashboard/log" replace />
  }
  const workoutId = session.workoutId
  const timed = session.startedAt !== null
  const openIndex = Math.min(Math.max(session.openIndex, 0), session.exercises.length - 1)
  const open: PendingExercise | undefined = session.exercises[openIndex]
  const filledSets = session.exercises.flatMap((exercise) => exercise.sets.filter((set) => counts('past', set))).length
  // The newest "last time" among the exercises, for the line about where the sets came from
  const filledFrom = session.exercises.reduce<string | null>(
    (latest, exercise) => (exercise.lastDoneAt && (latest === null || exercise.lastDoneAt > latest) ? exercise.lastDoneAt : latest),
    null,
  )

  // Every change goes to the screen and to this device's storage at once
  function update(next: PendingSession) {
    const current = { ...next, reviewing: false }
    setSession(current)
    savePending(current)
  }

  // Next, the first time: the sets are filled in from the last session before then. An error (say,
  // the server can't be reached) goes back to the When card, which shows it.
  async function firstSet(current: PendingSession, times: PastTimes, startedAt: string, endedAt: string | null) {
    const withTimes = { ...current, startedAt, endedAt, past: times }
    if (current.exercises.length > 0) {
      update(withTimes)
      return
    }
    update(fillFromDraft(withTimes, await getDraft(workoutId, startedAt)))
  }

  function changeExercise(current: PendingSession, index: number, exercise: PendingExercise) {
    update({ ...current, exercises: current.exercises.map((item, position) => (position === index ? exercise : item)) })
  }

  function jumpTo(current: PendingSession, index: number) {
    setJumped(true)
    update({ ...current, openIndex: index })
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

  const addLabel =
    session.exercises.length >= MAX_EXERCISES ? null : picking && !exercises ? t('tracker.log.loadingExercises') : t('tracker.log.addAnExercise')

  // The bottom padding keeps the end of the page clear of Review on phones
  return (
    <div className={timed ? 'max-sm:pb-28' : undefined}>
      <meta name="robots" content="noindex" />
      <LogHeader backTo="/dashboard" backLabel={t('tracker.log.backHomeKept')} title={session.title} subtitle={t('tracker.log.doneEarlier')} />

      <div className="max-w-2xl">
        <WhenCard
          past={session.past}
          set={timed}
          busyText={`${t('tracker.log.loadingLastTime')} ${t('auth.wakeNote')}`}
          onFirstSet={(times, startedAt, endedAt) => firstSet(session, times, startedAt, endedAt)}
          onChange={(times) => update(withPastTimes(session, times, Date.now()))}
        />

        {timed && (
          <>
            {filledFrom && (
              <p className="mt-3 flex gap-2 rounded-2xl bg-accent-50 px-3 py-2.5 text-[13px] leading-snug text-accent-800 dark:bg-accent-400/10 dark:text-accent-200">
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-px shrink-0">
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
                <span>{t('tracker.log.pastFilledFrom', { date: formatDay(filledFrom) })}</span>
              </p>
            )}

            {!open && <p className="mt-4 text-slate-500 dark:text-slate-400">{t('tracker.log.noExercises')}</p>}

            {/* The open exercise opens in its own place in the list, so the order never changes */}
            <ExerciseList
              exercises={session.exercises}
              mode="past"
              openIndex={openIndex}
              onOpen={(index) => jumpTo(session, index)}
              addLabel={addLabel}
              onAdd={openPicker}
            >
              {open && (
                <PastExercise
                  key={open.exerciseId}
                  exercise={open}
                  number={openIndex + 1}
                  focusOnOpen={jumped}
                  onChange={(changed) => changeExercise(session, openIndex, changed)}
                  onRemove={() => removeExercise(session, openIndex)}
                />
              )}
            </ExerciseList>
            {pickError && (
              <p role="alert" className={`${formError} mt-2`}>
                {pickError}
              </p>
            )}

            <SessionEnd onDiscard={discard} />
          </>
        )}
      </div>

      {timed && (
        <LogFooter>
          <button type="button" onClick={() => review(session)} className={bigAccentButton}>
            {t('tracker.log.reviewSets', { count: filledSets })}
          </button>
        </LogFooter>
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
