import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router'
import Scene from '../components/scene/Scene'
import ExercisePicker from '../components/tracker/ExercisePicker'
import WhenCard from '../components/tracker/WhenCard'
import YardEnd from '../components/yard/YardEnd'
import YardPanel from '../components/yard/YardPanel'
import YardRock from '../components/yard/YardRock'
import YardStage from '../components/yard/YardStage'
import YardTable from '../components/yard/YardTable'
import YardTags from '../components/yard/YardTags'
import YardTools from '../components/yard/YardTools'
import { usePageMeta } from '../hooks/usePageMeta'
import { useScreen } from '../hooks/useScreen'
import { useYardPanel } from '../hooks/useYardPanel'
import { exerciseName } from '../lib/builtInNames'
import { signFit } from '../lib/community'
import { withSetAdded, withoutSet } from '../lib/liveLog'
import {
  MAX_EXERCISES,
  clearPending,
  counts,
  fillFromDraft,
  fromExercise,
  loadPending,
  readPastTimes,
  savePending,
  withPastTimes,
  type PastTimes,
  type PendingExercise,
  type PendingSession,
} from '../lib/pendingSession'
import { dayLabel, formatDay, formatTime, getDraft, getExercises, type Exercise } from '../lib/tracker'

// Adding a gym session you've already done, in the same training yard as a live one (Part 178): when it was first, then
// its sets, filled in from the sessions before that time, one exercise on the board at a time. The rock says when it was,
// and brings that form back. The length is optional.
export default function LogPast() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  usePageMeta({ title: t('tracker.log.pastTitle') })
  const [session, setSession] = useState(() => loadPending())
  const [exercises, setExercises] = useState<Exercise[] | null>(null) // for the picker, loaded when it opens
  const [picking, setPicking] = useState(false)
  const [pickError, setPickError] = useState<string | null>(null)
  const [jumped, setJumped] = useState(false) // you've moved to another exercise since the page opened
  const [changingWhen, setChangingWhen] = useState(false)
  const [whenReady, setWhenReady] = useState(true) // false while the time you're changing can't be right yet
  const desk = useScreen() === 'desk'
  const openId = session?.exercises[Math.min(Math.max(session.openIndex, 0), session.exercises.length - 1)]?.exerciseId
  const [shown, show] = useYardPanel(openId)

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
    setChangingWhen(false)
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

  const when = session.past
  const last = openIndex === session.exercises.length - 1
  const reviewText = t('tracker.log.reviewSets', { count: filledSets })
  const tools = open && (
    <YardTools
      exercise={open}
      panel={shown.panel}
      onAddSet={() => changeExercise(session, openIndex, withSetAdded(open))}
      onPanel={(panel) => show({ panel })}
    />
  )
  const asking = !timed || changingWhen

  return (
    <>
      <Scene
        look="yard earlier"
        title={session.title}
        fit={signFit(session.title)}
        back={{ to: '/dashboard', label: t('tracker.tabs.home'), long: t('tracker.log.backHomeKept') }}
      >
        <p className="yard-clock">{t('tracker.log.doneEarlier')}</p>
        {timed && (
          <button type="button" onClick={() => review(session)} className="yard-finish">
            {t('tracker.log.review')}
          </button>
        )}
        <YardStage move="list" mode="past" exercise={asking ? undefined : open} />
        {asking ? (
          <section className="cream yard-board yard-when">
            <WhenCard
              past={session.past}
              set={timed}
              busyText={`${t('tracker.log.loadingLastTime')} ${t('auth.wakeNote')}`}
              onFirstSet={(times, startedAt, endedAt) => firstSet(session, times, startedAt, endedAt)}
              onChange={(times) => {
                setWhenReady(readPastTimes(times, Date.now()).ok)
                update(withPastTimes(session, times, Date.now()))
              }}
            />
            <p className="yard-hint">{t('tracker.log.tookHint')}</p>
            {timed && (
              <button type="button" disabled={!whenReady} onClick={() => setChangingWhen(false)} className="yard-done" data-words>
                <span>{t('tracker.log.done')}</span>
              </button>
            )}
          </section>
        ) : open ? (
          <YardTable
            key={open.exerciseId}
            exercise={open}
            focusOnOpen={jumped}
            filledFrom={filledFrom && t('tracker.log.pastFilledFrom', { date: formatDay(filledFrom) })}
            action={last ? reviewText : t('tracker.log.nextNamed', { name: exerciseName(session.exercises[openIndex + 1].exerciseId, session.exercises[openIndex + 1].name) })}
            onChange={(changed) => changeExercise(session, openIndex, changed)}
            onAction={() => (last ? review(session) : jumpTo(session, openIndex + 1))}
          >
            <YardPanel
              exercise={open}
              panel={shown.panel}
              setLabel={open.sets.length > 1 ? t('tracker.log.removeLastSet') : null}
              onPanel={(panel) => show({ panel })}
              onNote={(note) => changeExercise(session, openIndex, { ...open, note })}
              onRemoveSet={() => {
                show({ panel: null })
                changeExercise(session, openIndex, withoutSet(open, open.sets.length - 1))
              }}
              onRemove={() => removeExercise(session, openIndex)}
            />
            {desk && tools}
          </YardTable>
        ) : (
          <section className="cream yard-board">
            <p className="yard-empty">{t('tracker.log.noExercises')}</p>
            <button type="button" onClick={openPicker} className="yard-done" data-words>
              <span>{addLabel}</span>
            </button>
          </section>
        )}
        <YardRock>
          <p className="yard-progress">
            <b>{session.startedAt ? `${dayLabel(session.startedAt)} · ${formatTime(session.startedAt)}` : t('tracker.log.whenTitle')}</b>
            <small>
              {!session.startedAt
                ? t('tracker.log.beingAdded')
                : session.endedAt && when?.minutes
                  ? t('tracker.log.minutes', { count: Number(when.minutes) })
                  : t('tracker.log.noLength')}
            </small>
          </p>
          {timed && !changingWhen && (
            <button type="button" onClick={() => setChangingWhen(true)} className="clay-button">
              {t('tracker.log.changeTimes')}
            </button>
          )}
        </YardRock>
        {timed ? (
          <YardTags exercises={session.exercises} mode="past" openIndex={openIndex} onOpen={(index) => jumpTo(session, index)} addLabel={addLabel} onAdd={openPicker} />
        ) : (
          <p className="yard-plank">{t('tracker.log.whenFirst')}</p>
        )}
        {pickError && (
          <p role="alert" className="scene-note scene-problem yard-problem">
            {pickError}
          </p>
        )}
        {!desk && !asking && tools}
        <YardEnd onDiscard={discard} />
      </Scene>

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
