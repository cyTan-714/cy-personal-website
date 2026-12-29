import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import Board from '../components/session/Board'
import StopScene from '../components/session/StopScene'
import StopWait from '../components/session/StopWait'
import ExerciseCard from '../components/tracker/ExerciseCard'
import ExercisePicker from '../components/tracker/ExercisePicker'
import ActivityForm from '../components/tracker/activity/ActivityForm'
import FootFields from '../components/tracker/FootFields'
import PastWhen from '../components/tracker/PastWhen'
import PlaceButton from '../components/tracker/PlaceButton'
import PlaceChooser from '../components/tracker/PlaceChooser'
import ProblemDialog from '../components/tracker/ProblemDialog'
import ProblemList from '../components/tracker/ProblemList'
import VisibilityChoice from '../components/tracker/VisibilityChoice'
import { usePageMeta } from '../hooks/usePageMeta'
import { useScreen } from '../hooks/useScreen'
import { ApiError } from '../lib/api'
import { stopPicture } from '../lib/island/stops'
import {
  MAX_EXERCISES,
  boulderTotals,
  findProblems,
  fromExercise,
  fromSaved,
  gradesOf,
  toEditRequest,
  toPendingPlace,
  withActivity,
  withFoot,
  type PendingClimb,
  type PendingExercise,
  type PendingSession,
} from '../lib/pendingSession'
import {
  getExercises,
  getGrading,
  getSession,
  gradeLabel,
  updateSession,
  type Exercise,
  type GradeSystemInfo,
  type PlaceListItem,
} from '../lib/tracker'

// Changing a saved session: its title, when it was, its exercises and sets (or its place and
// problems, or a run's or hike's distance, time and climb), the note and who can see it. It's the session's own stop of the
// trail (Part 159) with Pip checking a list, and uses the same cards and dialogs as logging one. The changes stay on this
// page until you save them; the server works the records out again.
export default function SessionEdit() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { id } = useParams()
  const sessionId = Number(id)
  const validId = Number.isInteger(sessionId) && sessionId > 0
  usePageMeta({ title: t('tracker.editSession.title') })
  const [session, setSession] = useState<PendingSession | null>(null)
  const [exercises, setExercises] = useState<Exercise[]>([]) // for the exercise picker (gym only)
  const [notFound, setNotFound] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [editingTimes, setEditingTimes] = useState(false)
  const [picking, setPicking] = useState(false)
  // 'new' while logging a problem, or the id of the problem being changed
  const [logging, setLogging] = useState<string | null>(null)
  const [changingPlace, setChangingPlace] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [now] = useState(() => Date.now())
  const desk = useScreen() === 'desk'

  // The session, then what changing it needs: the exercise list for the gym, the grade lists for bouldering
  useEffect(() => {
    if (!validId) return
    let cancelled = false
    getSession(sessionId)
      .then(async (saved) => {
        const [list, grading] = await Promise.all([
          saved.type === 'gym' ? getExercises() : Promise.resolve<Exercise[]>([]),
          saved.type === 'bouldering' ? getGrading() : Promise.resolve<GradeSystemInfo[]>([]),
        ])
        if (cancelled) return
        setExercises(list)
        setSession(fromSaved(saved, list, grading))
      })
      .catch((err: unknown) => {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 404) setNotFound(true)
        else setLoadError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [sessionId, validId])

  if (!validId || notFound || !session) {
    const missing = !validId || notFound
    return (
      <StopScene
        back={missing ? '/dashboard/sessions' : `/dashboard/sessions/${sessionId}`}
        backText={missing ? t('tracker.session.back') : t('tracker.editSession.back')}
        move="list"
        sign={<h1>{t('tracker.editSession.title')}</h1>}
      >
        <StopWait problem={missing ? t('tracker.session.notFound') : loadError} />
      </StopScene>
    )
  }

  const bouldering = session.type === 'bouldering'
  const system = session.gradeSystem ?? 'bumpDots'
  const grades = gradesOf(session)
  const totals = boulderTotals(session)
  const lastGrade = session.climbs.at(-1)?.grade ?? grades[0]?.grade ?? ''
  const newestFirst = [...session.climbs].reverse()
  const editing = logging === null || logging === 'new' ? undefined : session.climbs.find((climb) => climb.id === logging)
  // What still needs fixing before it can be saved: the same checks as a new session, plus the title
  const title = session.title.trim()
  const issues = [...(title.length === 0 || title.length > 60 ? [t('tracker.editSession.badTitle')] : []), ...findProblems(session, now)]

  function update(next: PendingSession) {
    setSession(next)
    setError(null)
  }

  function changeExercise(current: PendingSession, index: number, exercise: PendingExercise) {
    update({ ...current, exercises: current.exercises.map((item, position) => (position === index ? exercise : item)) })
  }

  function removeExercise(current: PendingSession, index: number) {
    update({ ...current, exercises: current.exercises.filter((_, position) => position !== index), openIndex: -1 })
  }

  function addExercises(current: PendingSession, ids: number[]) {
    const added = ids
      .map((exerciseId) => exercises.find((exercise) => exercise.id === exerciseId))
      .filter((exercise): exercise is Exercise => exercise !== undefined)
      .map(fromExercise)
      .slice(0, MAX_EXERCISES - current.exercises.length)
    update({ ...current, exercises: [...current.exercises, ...added], openIndex: current.exercises.length })
    setPicking(false)
  }

  function saveClimb(current: PendingSession, climb: PendingClimb) {
    const known = current.climbs.some((item) => item.id === climb.id)
    const climbs = known ? current.climbs.map((item) => (item.id === climb.id ? climb : item)) : [...current.climbs, climb]
    update({ ...current, climbs })
    setLogging(null)
  }

  function removeClimb(current: PendingSession, climbId: string) {
    update({ ...current, climbs: current.climbs.filter((item) => item.id !== climbId) })
    setLogging(null)
  }

  // With problems logged, the session stays in its grade system; without any, it follows the place
  function changePlace(current: PendingSession, place: PlaceListItem) {
    const gradeSystem = current.climbs.length === 0 ? place.gradeSystem : current.gradeSystem
    update({ ...current, place: toPendingPlace(place), gradeSystem })
    setChangingPlace(false)
  }

  async function save(current: PendingSession) {
    setSaving(true)
    setError(null)
    try {
      await updateSession(sessionId, toEditRequest(current))
      navigate(`/dashboard/sessions/${sessionId}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setSaving(false)
    }
  }

  const form = session.foot !== null || session.activity !== null // one form with the day and time in it

  const when = !form && (
    <Board bare>
      <PastWhen
        past={session.past}
        startedAt={session.startedAt}
        endedAt={session.endedAt}
        editing={editingTimes}
        onEditingChange={setEditingTimes}
        hasContent
        busyText=""
        onSave={(times, startedAt, endedAt) => update({ ...session, past: times, startedAt, endedAt })}
      />
    </Board>
  )

  const place = bouldering && (
    <Board>
      <PlaceButton place={session.place} system={system} onClick={() => setChangingPlace(true)} />
      <dl className="mt-2.5 grid grid-cols-3 gap-2">
        <div className="stop-number">
          <dt>{t('tracker.bouldering.sends')}</dt>
          <dd>{totals.sends}</dd>
        </div>
        <div className="stop-number">
          <dt>{t('tracker.bouldering.hardest')}</dt>
          <dd>{totals.hardest ? gradeLabel(t, system, totals.hardest) : '–'}</dd>
        </div>
        <div className="stop-number">
          <dt>{t('tracker.bouldering.flashes')}</dt>
          <dd>{totals.flashes}</dd>
        </div>
      </dl>
    </Board>
  )

  // What you did, the biggest board
  const work = session.foot ? (
    <Board>
      <FootFields foot={session.foot} onChange={(foot) => update(withFoot(session, foot, Date.now()))} />
    </Board>
  ) : session.activity ? (
    <Board>
      <ActivityForm activity={session.activity} onChange={(activity) => update(withActivity(session, activity, Date.now()))} />
    </Board>
  ) : bouldering ? (
    <Board title={t('tracker.bouldering.problemsNewestFirst', { count: totals.problems })}>
      <button type="button" onClick={() => setLogging('new')} className="clay-button mb-3 w-full">
        {t('tracker.bouldering.logProblem')}
      </button>
      {newestFirst.length === 0 ? (
        <p className="font-sans text-sm text-slate-600">{t('tracker.bouldering.noProblems')}</p>
      ) : (
        <ProblemList climbs={newestFirst} system={system} onOpen={setLogging} />
      )}
    </Board>
  ) : (
    <Board title={t('tracker.session.exercises', { count: session.exercises.length })}>
      <div className="space-y-2">
        {session.exercises.length === 0 && <p className="font-sans text-sm text-slate-600">{t('tracker.log.noExercises')}</p>}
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
            onNext={index < session.exercises.length - 1 ? () => update({ ...session, openIndex: index + 1 }) : undefined}
          />
        ))}
        {session.exercises.length < MAX_EXERCISES && (
          <button type="button" onClick={() => setPicking(true)} className="clay-button w-full">
            {t('tracker.log.addExercise')}
          </button>
        )}
      </div>
    </Board>
  )

  const note = (
    <div className="stop-paper stop-lines cream">
      <label htmlFor="session-note">
        {t('tracker.log.sessionNote')} <small>{t('tracker.log.optional')}</small>
      </label>
      <textarea
        id="session-note"
        rows={4}
        maxLength={1000}
        value={session.note}
        onChange={(event) => update({ ...session, note: event.target.value })}
        placeholder={t('tracker.log.sessionNotePlaceholder')}
      />
    </div>
  )

  const end = (
    <>
      <Board title={t('tracker.log.whoSees')} titleId="who-sees">
        <div className="-mt-3">
          <VisibilityChoice labelledBy="who-sees" value={session.visibility} type={session.type} onChange={(visibility) => update({ ...session, visibility })} />
        </div>
      </Board>
      {issues.length > 0 && (
        <Board title={t('tracker.log.problems.title')}>
          <ul className="list-disc space-y-1 pl-5 font-sans text-sm">
            {issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </Board>
      )}
      <div>
        {error && (
          <p role="alert" className="scene-note scene-problem mb-3">
            {error}
          </p>
        )}
        <div className="flex gap-3">
          <button type="button" disabled={issues.length > 0 || saving} onClick={() => save(session)} className="clay-button clay-orange min-h-12! flex-1 disabled:cursor-not-allowed! disabled:opacity-100! disabled:saturate-50">
            {saving ? t('tracker.editSession.saving') : t('tracker.editSession.save')}
          </button>
          <Link to={`/dashboard/sessions/${sessionId}`} className="clay-button min-h-12! flex-1">
            {t('tracker.editSession.cancel')}
          </Link>
        </div>
        <p className="scene-note mt-3 text-[13px]!">{saving ? t('auth.wakeNote') : t('tracker.editSession.recordsNote')}</p>
      </div>
    </>
  )

  return (
    <>
      <StopScene
        back={`/dashboard/sessions/${sessionId}`}
        backText={t('tracker.editSession.back')}
        picture={stopPicture({ type: session.type, sport: session.activity?.sport ?? null, trainedAs: null })}
        move="list"
        sign={
          <>
            <h1 className="stop-small">{t('tracker.editSession.title')}</h1>
            <label htmlFor="session-title" className="sr-only">
              {t('tracker.editSession.name')}
            </label>
            <input
              id="session-title"
              type="text"
              maxLength={60}
              autoComplete="off"
              value={session.title}
              onChange={(event) => update({ ...session, title: event.target.value })}
              className="stop-title"
            />
          </>
        }
      >
        {editingTimes ? (
          // Only the day and time meanwhile, so nothing is saved with half a change
          <div className="stop-boards" data-one="">
            {when}
          </div>
        ) : desk ? (
          // The board you change the most in is the widest: first for a form, or between the small ones
          <div className="stop-boards" data-three={form ? 'first' : 'middle'}>
            {form && <div className="stop-column">{work}</div>}
            <div className="stop-column">
              {when}
              {place}
              {note}
            </div>
            {!form && <div className="stop-column">{work}</div>}
            <div className="stop-column">{end}</div>
          </div>
        ) : (
          <div className="stop-boards">
            <div className="stop-column">
              {when}
              {place}
              {work}
            </div>
            <div className="stop-column">
              {note}
              {end}
            </div>
          </div>
        )}
      </StopScene>

      {picking && (
        <ExercisePicker
          exercises={exercises}
          alreadyIn={session.exercises.map((exercise) => exercise.exerciseId)}
          alreadyInLabel={t('tracker.log.alreadyInSession')}
          onAdd={(ids) => addExercises(session, ids)}
          onCreated={(exercise) => setExercises((current) => [exercise, ...current])}
          onClose={() => setPicking(false)}
        />
      )}
      {logging !== null && (
        <ProblemDialog
          system={system}
          grades={grades}
          climb={editing}
          defaultGrade={lastGrade}
          onSave={(climb) => saveClimb(session, climb)}
          onRemove={editing ? () => removeClimb(session, editing.id) : undefined}
          onClose={() => setLogging(null)}
        />
      )}
      {changingPlace && (
        <PlaceChooser
          title={t('tracker.bouldering.changePlace')}
          currentPlaceId={session.place?.id ?? null}
          onPick={(place) => changePlace(session, place)}
          onClose={() => setChangingPlace(false)}
        />
      )}
    </>
  )
}
