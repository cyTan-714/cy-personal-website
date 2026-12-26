import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import BackLink from '../components/BackLink'
import { accentButton, secondaryButton } from '../components/buttonStyles'
import { fieldLabel, formError, textInput } from '../components/formStyles'
import { plainTile } from '../components/layoutStyles'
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
import { ApiError } from '../lib/api'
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

const statBox = 'rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900'
const statLabel = 'text-xs font-medium text-slate-500 dark:text-slate-400'
const statValue = 'font-display text-xl font-semibold text-slate-900 tabular-nums dark:text-white'

// Changing a saved session: its title, when it was, its exercises and sets (or its place and
// problems, or a run's or hike's distance, time and climb), the note and who can see it. It uses the same cards and dialogs as logging one,
// and keeps the changes on this page until you save them. The server works the records out again.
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

  const back = <BackLink to={`/dashboard/sessions/${sessionId}`}>{t('tracker.editSession.back')}</BackLink>

  if (!validId || notFound) {
    return (
      <div className="space-y-6">
        <meta name="robots" content="noindex" />
        <BackLink to="/dashboard/sessions">{t('tracker.session.back')}</BackLink>
        <p>{t('tracker.session.notFound')}</p>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="space-y-6">
        <meta name="robots" content="noindex" />
        {back}
        {loadError ? (
          <p role="alert" className={formError}>
            {loadError}
          </p>
        ) : (
          <div aria-live="polite" className="text-slate-500 dark:text-slate-400">
            <p>{t('tracker.session.loading')}</p>
            <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
          </div>
        )}
      </div>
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

  return (
    <div className="space-y-6">
      <meta name="robots" content="noindex" />
      {back}

      <header className="max-w-2xl">
        <p className="text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">{t('tracker.editSession.eyebrow')}</p>
        <h1 className="mt-2 text-3xl leading-tight font-semibold tracking-tight text-slate-900 md:text-4xl dark:text-white">
          {title || t('tracker.editSession.title')}
        </h1>
      </header>

      <div className="max-w-2xl">
        <label htmlFor="session-title" className={fieldLabel}>
          {t('tracker.editSession.name')}
        </label>
        <input
          id="session-title"
          type="text"
          maxLength={60}
          autoComplete="off"
          value={session.title}
          onChange={(event) => update({ ...session, title: event.target.value })}
          className={textInput}
        />
      </div>

      {session.foot && (
        <div className={`${plainTile} max-w-2xl p-3.5`}>
          <FootFields foot={session.foot} onChange={(foot) => update(withFoot(session, foot, Date.now()))} />
        </div>
      )}

      {session.activity && (
        <div className="max-w-2xl">
          <ActivityForm activity={session.activity} onChange={(activity) => update(withActivity(session, activity, Date.now()))} />
        </div>
      )}

      {!session.foot && !session.activity && (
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
      )}

      {!editingTimes && (
        <>
          {session.foot || session.activity ? null : bouldering ? (
            <>
              <PlaceButton place={session.place} system={system} onClick={() => setChangingPlace(true)} />
              <dl className="grid max-w-2xl grid-cols-3 gap-2">
                <div className={statBox}>
                  <dt className={statLabel}>{t('tracker.bouldering.sends')}</dt>
                  <dd className={statValue}>{totals.sends}</dd>
                </div>
                <div className={statBox}>
                  <dt className={statLabel}>{t('tracker.bouldering.hardest')}</dt>
                  <dd className={statValue}>{totals.hardest ? gradeLabel(t, system, totals.hardest) : '–'}</dd>
                </div>
                <div className={statBox}>
                  <dt className={statLabel}>{t('tracker.bouldering.flashes')}</dt>
                  <dd className={statValue}>{totals.flashes}</dd>
                </div>
              </dl>
              <button type="button" onClick={() => setLogging('new')} className={`${secondaryButton} w-full max-w-2xl justify-center border-dashed`}>
                {t('tracker.bouldering.logProblem')}
              </button>
              <section aria-labelledby="problems-title" className="max-w-2xl">
                <h2 id="problems-title" className="font-sans text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">
                  {t('tracker.bouldering.problemsNewestFirst', { count: totals.problems })}
                </h2>
                {newestFirst.length === 0 ? (
                  <p className="mt-2 text-slate-500 dark:text-slate-400">{t('tracker.bouldering.noProblems')}</p>
                ) : (
                  <ProblemList climbs={newestFirst} system={system} onOpen={setLogging} />
                )}
              </section>
            </>
          ) : (
            <div className="max-w-2xl space-y-3">
              {session.exercises.length === 0 && <p className="text-slate-500 dark:text-slate-400">{t('tracker.log.noExercises')}</p>}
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
                <button type="button" onClick={() => setPicking(true)} className={`${secondaryButton} w-full justify-center border-dashed`}>
                  {t('tracker.log.addExercise')}
                </button>
              )}
            </div>
          )}

          <div className="max-w-2xl">
            <label htmlFor="session-note" className={fieldLabel}>
              {t('tracker.log.sessionNote')}{' '}
              <span className="font-normal text-slate-500 dark:text-slate-400">{t('tracker.log.optional')}</span>
            </label>
            <textarea
              id="session-note"
              rows={3}
              maxLength={1000}
              value={session.note}
              onChange={(event) => update({ ...session, note: event.target.value })}
              placeholder={t('tracker.log.sessionNotePlaceholder')}
              className={textInput}
            />
          </div>

          <section aria-labelledby="who-sees" className="max-w-2xl">
            <h2 id="who-sees" className="font-sans text-base font-semibold text-slate-900 dark:text-white">
              {t('tracker.log.whoSees')}
            </h2>
            <VisibilityChoice labelledBy="who-sees" value={session.visibility} type={session.type} onChange={(visibility) => update({ ...session, visibility })} />
          </section>

          {issues.length > 0 && (
            <div className="max-w-2xl rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
              <p className="font-semibold">{t('tracker.log.problems.title')}</p>
              <ul className="mt-1 list-disc space-y-1 pl-5">
                {issues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            </div>
          )}
          {error && (
            <p role="alert" className={`max-w-2xl ${formError}`}>
              {error}
            </p>
          )}

          <div className="flex max-w-2xl flex-wrap items-center gap-3 border-t border-slate-200 pt-6 dark:border-slate-800">
            <button type="button" disabled={issues.length > 0 || saving} onClick={() => save(session)} className={accentButton}>
              {saving ? t('tracker.editSession.saving') : t('tracker.editSession.save')}
            </button>
            <Link to={`/dashboard/sessions/${sessionId}`} className={secondaryButton}>
              {t('tracker.editSession.cancel')}
            </Link>
          </div>
          <p className="-mt-3 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
            {saving ? t('auth.wakeNote') : t('tracker.editSession.recordsNote')}
          </p>
        </>
      )}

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
    </div>
  )
}
