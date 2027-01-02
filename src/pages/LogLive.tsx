import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router'
import Scene from '../components/scene/Scene'
import ExercisePicker from '../components/tracker/ExercisePicker'
import YardEnd from '../components/yard/YardEnd'
import YardPanel from '../components/yard/YardPanel'
import YardRest from '../components/yard/YardRest'
import YardRock from '../components/yard/YardRock'
import YardSets from '../components/yard/YardSets'
import YardStage from '../components/yard/YardStage'
import YardTags from '../components/yard/YardTags'
import YardTools from '../components/yard/YardTools'
import { usePageMeta } from '../hooks/usePageMeta'
import { useScreen } from '../hooks/useScreen'
import { useYardPanel } from '../hooks/useYardPanel'
import { exerciseName } from '../lib/builtInNames'
import { signFit } from '../lib/community'
import { allSetsDone, nextExerciseIndex, withSetAdded, withoutSet } from '../lib/liveLog'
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
import { yardMove } from '../lib/yard'

// Longer than this, the timer was left running: the session is saved without a length
const MAX_LENGTH_MS = 12 * 60 * 60 * 1000
// How long Pip is happy about a set you finished
const CHEER_MS = 2500

// Logging a gym session as you train, one set at a time, in Pip's training yard (Part 178): the exercise you're on is on
// the big board, the rest of the session is a row of tags to jump between, and a rest countdown runs on the rock after
// each set. Everything is kept on this device as you go (see pendingSession.ts), so the back arrow can leave it running.
export default function LogLive() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  usePageMeta({ title: t('tracker.log.liveTitle') })
  // The session comes from this device's storage, where the Log page put it
  const [session, setSession] = useState(() => loadPending())
  const [now, setNow] = useState(() => Date.now())
  const [exercises, setExercises] = useState<Exercise[] | null>(null) // for the picker, loaded when it opens
  const [picking, setPicking] = useState(false)
  const [pickError, setPickError] = useState<string | null>(null)
  const [jumped, setJumped] = useState(false) // you've moved to another exercise since the page opened
  const [cheerAt, setCheerAt] = useState<number | null>(null) // when you last ticked a set off
  const desk = useScreen() === 'desk'
  const openId = session?.exercises[Math.min(Math.max(session.openIndex, 0), session.exercises.length - 1)]?.exerciseId
  const [shown, show] = useYardPanel(openId)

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
  const nextName = nextIndex === null ? null : exerciseName(session.exercises[nextIndex].exerciseId, session.exercises[nextIndex].name)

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
    if (setDoneAt !== undefined) setCheerAt(setDoneAt)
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
  // longer too, so the bar under the time keeps its pace.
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

  // The set the remove button means: the one you're on, as long as it isn't the only one
  const removable = open ? (shown.changing ?? open.sets.findIndex((set) => !set.done)) : -1
  const tools = open && (
    <YardTools
      exercise={open}
      panel={shown.panel}
      onAddSet={() => changeExercise(session, openIndex, withSetAdded(open))}
      onPanel={(panel) => show({ panel })}
    />
  )

  return (
    <>
      <Scene
        look="yard"
        title={session.title}
        fit={signFit(session.title)}
        back={{ to: '/dashboard', label: t('tracker.tabs.home'), long: t('tracker.log.backHome') }}
      >
        {/* The clock changes every second, so it isn't announced */}
        <p className="yard-clock">{formatClock(elapsed)}</p>
        <button type="button" onClick={() => finish(session)} className="yard-finish">
          {t('tracker.log.finish')}
        </button>
        <YardStage move={yardMove(open)} mode="live" exercise={open} cheer={cheerAt !== null && now - cheerAt < CHEER_MS} />
        {open ? (
          <YardSets
            key={open.exerciseId}
            exercise={open}
            nextName={nextName}
            focusOnOpen={jumped}
            open={shown}
            onOpen={show}
            onChange={(changed, setDoneAt) => changeExercise(session, openIndex, changed, setDoneAt)}
            onNext={() => nextIndex !== null && jumpTo(session, nextIndex)}
            onFinish={() => finish(session)}
          >
            <YardPanel
              exercise={open}
              panel={shown.panel}
              setLabel={removable !== -1 && open.sets.length > 1 ? t('tracker.log.removeSet') : null}
              onPanel={(panel) => show({ panel })}
              onNote={(note) => changeExercise(session, openIndex, { ...open, note })}
              onRemoveSet={() => {
                show({ changing: null, panel: null })
                changeExercise(session, openIndex, withoutSet(open, removable))
              }}
              onRemove={() => removeExercise(session, openIndex)}
            />
            {desk && tools}
          </YardSets>
        ) : (
          <section className="cream yard-board">
            <p className="yard-empty">{t('tracker.log.noExercises')}</p>
            <button type="button" onClick={openPicker} className="yard-done" data-words>
              <span>{addLabel}</span>
            </button>
          </section>
        )}
        {restEndsAt !== null ? (
          <YardRest
            endsAt={restEndsAt}
            length={session.restLength ?? session.restSeconds ?? 0}
            now={now}
            overLabel={open && allSetsDone(open) && nextName ? t('tracker.log.restOverNext', { name: nextName }) : t('tracker.log.restOver')}
            onAdjust={(seconds) => adjustRest(session, seconds)}
            onClose={() => update({ ...session, restEndsAt: null, restLength: null })}
          />
        ) : (
          <YardRock>
            <p className="yard-progress">
              <b>{!open ? t('tracker.log.liveTitle') : totals.volumeKg > 0 ? `${setsLine} · ${formatVolume(totals.volumeKg)}` : setsLine}</b>
              <small>{open ? t('tracker.log.exerciseOf', { number: openIndex + 1, total: session.exercises.length }) : t('tracker.log.startedAt', { time: formatTime(startedAt) })}</small>
              <i aria-hidden="true">
                <i style={{ scale: `${allSets === 0 ? 0 : totals.sets / allSets} 1` }} />
              </i>
            </p>
          </YardRock>
        )}
        <YardTags exercises={session.exercises} mode="live" openIndex={openIndex} onOpen={(index) => jumpTo(session, index)} addLabel={addLabel} onAdd={openPicker} />
        {pickError && (
          <p role="alert" className="scene-note scene-problem yard-problem">
            {pickError}
          </p>
        )}
        {!desk && tools}
        <YardEnd started={t('tracker.log.startedAt', { time: formatTime(startedAt) })} onDiscard={discard} />
      </Scene>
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
    </>
  )
}
