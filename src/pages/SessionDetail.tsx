import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import BackLink from '../components/BackLink'
import { accentButton, rowIconButton, secondaryButton } from '../components/buttonStyles'
import { fieldLabel, formError, textInput } from '../components/formStyles'
import { plainTile } from '../components/layoutStyles'
import ElevationProfile from '../components/tracker/ElevationProfile'
import GameList from '../components/tracker/activity/GameList'
import ProblemList from '../components/tracker/ProblemList'
import RouteMapCard from '../components/tracker/RouteMapCard'
import SessionKudos from '../components/tracker/SessionKudos'
import ShareIcon from '../components/tracker/ShareIcon'
import SplitsTable from '../components/tracker/SplitsTable'
import VisibilityChoice from '../components/tracker/VisibilityChoice'
import { usePageMeta } from '../hooks/usePageMeta'
import { useSessionRoute } from '../hooks/useSessionRoute'
import { useStartSession } from '../hooks/useStartSession'
import { activityLine, activityStats } from '../lib/activityStats'
import { exerciseName } from '../lib/builtInNames'
import { ApiError } from '../lib/api'
import {
  addComment,
  dayLabel,
  deleteComment,
  deleteSession,
  formatClock,
  formatKg,
  formatKm,
  formatMetres,
  formatMinutes,
  formatPace,
  formatTime,
  formatVolume,
  getSession,
  gradeLabel,
  isOnFoot,
  kindName,
  minutesBetween,
  sportRecordGain,
  sportRecordValue,
  sportRecords,
  placeName,
  secondsBetween,
  setSessionVisibility,
  localDay,
  sessionTitle,
  type SessionDetail as Session,
  type SessionRecord,
  type Visibility,
} from '../lib/tracker'

const eyebrow = 'text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400'
const sectionTitle = 'font-sans text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400'
const statBox = 'rounded-xl bg-slate-100 p-3 dark:bg-slate-800'
const statLabel = 'text-xs font-medium text-slate-500 dark:text-slate-400'
const statValue = 'mt-1 font-display text-2xl font-semibold text-slate-900 tabular-nums dark:text-white'
const statMuted = 'mt-1 pt-2 text-base font-medium text-slate-500 dark:text-slate-400'
const recordCard = 'rounded-2xl border border-amber-500/40 bg-amber-50 p-5 dark:border-amber-400/30 dark:bg-amber-400/10'
const recordBadge = 'inline-flex h-6 items-center rounded-md bg-amber-400 px-1.5 text-[11px] font-bold text-slate-950'
const dangerLink = 'inline-flex min-h-11 items-center px-2 text-sm font-medium text-red-700 hover:underline dark:text-red-400'

// One saved session: its totals, records, sets or problems (a run or hike has its distance, time,
// pace and climb) and note, who can see it, who gave it kudos, and your comments. From here you can edit it or delete it.
export default function SessionDetail() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { id } = useParams()
  const sessionId = Number(id)
  // Opened from History: back to the same search, kind and month there
  const history = `/dashboard/sessions${(useLocation().state as { history?: string } | null)?.history ?? ''}`
  const validId = Number.isInteger(sessionId) && sessionId > 0
  const [session, setSession] = useState<Session | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [visibilityStatus, setVisibilityStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [visibilityError, setVisibilityError] = useState<string | null>(null)
  const [comment, setComment] = useState('')
  const [commenting, setCommenting] = useState(false)
  const [commentError, setCommentError] = useState<string | null>(null)
  const [confirmComment, setConfirmComment] = useState<number | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const { startActivity, startingActivity } = useStartSession() // Add details on an "I trained today"
  usePageMeta({ title: session?.title ?? t('tracker.session.title') })
  // A run's or hike's route (map, elevation and splits), once the session says it has one
  const { state: route, retry: retryRoute } = useSessionRoute(sessionId, Boolean(session?.hasRoute) && isOnFoot(session?.type ?? 'gym'))

  useEffect(() => {
    if (!validId) return
    let cancelled = false
    getSession(sessionId)
      .then((loaded) => {
        if (!cancelled) setSession(loaded)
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

  // "+2.5 kg on your best", or "+1 rep at your best weight"
  function recordGain(record: SessionRecord) {
    const kg = Math.round((record.weightKg - record.previousWeightKg) * 100) / 100
    return kg > 0
      ? t('tracker.log.recordKg', { value: formatKg(kg) })
      : t('tracker.log.recordReps', { count: record.reps - record.previousReps })
  }

  // The change shows straight away, and goes back if the server says no
  async function changeVisibility(current: Session, next: Visibility) {
    if (next === current.visibility) return
    setSession({ ...current, visibility: next })
    setVisibilityStatus('saving')
    setVisibilityError(null)
    try {
      await setSessionVisibility(current.id, next)
      setVisibilityStatus('saved')
    } catch (err) {
      setSession(current)
      setVisibilityStatus('idle')
      setVisibilityError(err instanceof Error ? err.message : String(err))
    }
  }

  async function submitComment(event: FormEvent<HTMLFormElement>, current: Session) {
    event.preventDefault()
    const text = comment.trim()
    if (text === '') return
    setCommenting(true)
    setCommentError(null)
    try {
      const added = await addComment(current.id, text)
      setSession((latest) => latest && { ...latest, comments: [...latest.comments, added] })
      setComment('')
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : String(err))
    } finally {
      setCommenting(false)
    }
  }

  async function removeComment(current: Session, commentId: number) {
    setCommentError(null)
    try {
      await deleteComment(current.id, commentId)
      setSession((latest) => latest && { ...latest, comments: latest.comments.filter((item) => item.id !== commentId) })
      setConfirmComment(null)
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : String(err))
    }
  }

  async function remove(current: Session) {
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteSession(current.id)
      // The same search, but no longer with this session on the board
      const [path, query] = history.split('?')
      const params = new URLSearchParams(query)
      params.delete('session')
      navigate(`${path}?${params}`)
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : String(err))
      setDeleting(false)
    }
  }

  const back = <BackLink to={history}>{t('tracker.session.back')}</BackLink>

  if (!validId || notFound) {
    return (
      <div className="space-y-6">
        <meta name="robots" content="noindex" />
        {back}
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
  const onFoot = isOnFoot(session.type)
  const activity = session.type === 'activity'
  const trained = session.type === 'trained' // "I trained today": no details, so Add details instead of Edit
  const seconds = session.endedAt ? secondsBetween(session.startedAt, session.endedAt) : 0
  const sportOnes = sportRecords(session) // a run's, hike's, swim's or ride's
  const system = session.gradeSystem ?? 'bumpDots'
  const title = bouldering && session.place ? t('tracker.bouldering.titleAt', { title: session.title, place: placeName(session.place) }) : sessionTitle(session)
  const length = session.endedAt ? formatMinutes(minutesBetween(session.startedAt, session.endedAt)) : t('tracker.log.noLength')
  const kind = kindName(session)
  const climbs = session.climbs.map((climb, index) => ({ ...climb, id: String(index), note: climb.note ?? '' }))

  return (
    <div className="space-y-8">
      <meta name="robots" content="noindex" />
      {back}

      <header className="max-w-2xl">
        <p className={eyebrow}>{kind}</p>
        <h1 className="mt-2 text-3xl leading-tight font-semibold tracking-tight text-slate-900 md:text-4xl dark:text-white">{title}</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          {trained ? dayLabel(session.startedAt) : `${dayLabel(session.startedAt)} · ${formatTime(session.startedAt)} · ${length}`}
        </p>
        <Link to={`/dashboard/sessions/${session.id}/share`} className={`${secondaryButton} mt-4`}>
          <ShareIcon />
          {t('tracker.share.button')}
        </Link>
      </header>

      {onFoot && route.status === 'ready' && <RouteMapCard sessionId={session.id} points={route.route.points} type={session.type === 'hike' ? 'hike' : 'run'} />}
      {onFoot && route.status === 'loading' && (
        <p className="flex h-64 max-w-2xl items-center justify-center rounded-2xl bg-slate-100 text-sm text-slate-500 sm:h-80 dark:bg-slate-900 dark:text-slate-400">
          {t('tracker.foot.route.loading')}
        </p>
      )}
      {onFoot && route.status === 'failed' && (
        <div className="flex max-w-2xl flex-wrap items-center gap-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
          <p className="text-sm text-slate-600 dark:text-slate-400">{t('tracker.foot.route.failed')}</p>
          <button type="button" onClick={retryRoute} className={secondaryButton}>
            {t('app.tryAgain')}
          </button>
        </div>
      )}

      {trained ? null : activity ? (
        <div className="max-w-2xl">
          <dl className="grid grid-cols-3 gap-3">
            {activityStats(t, session).map((stat) => (
              <div key={stat.label} className={statBox}>
                <dt className={statLabel}>{stat.label}</dt>
                <dd className={`${statValue} whitespace-nowrap max-sm:text-lg`}>{stat.value}</dd>
              </div>
            ))}
          </dl>
          {activityLine(t, session) && <p className="mt-3 text-slate-900 dark:text-white">{activityLine(t, session)}</p>}
          {session.details?.games && session.details.games.length > 0 && <GameList games={session.details.games} />}
        </div>
      ) : onFoot ? (
        <dl className="grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
          <div className={statBox}>
            <dt className={statLabel}>{t('tracker.foot.distanceKm')}</dt>
            <dd className={statValue}>{formatKm(session.distanceM ?? 0, 2)}</dd>
          </div>
          <div className={statBox}>
            <dt className={statLabel}>{t('tracker.foot.time')}</dt>
            <dd className={statValue}>{seconds > 0 ? formatClock(seconds) : '–'}</dd>
          </div>
          <div className={statBox}>
            <dt className={statLabel}>{t('tracker.foot.pacePerKm')}</dt>
            <dd className={statValue}>{formatPace(session.distanceM, seconds) ?? '–'}</dd>
          </div>
          <div className={statBox}>
            <dt className={statLabel}>{t('tracker.foot.climb')}</dt>
            <dd className={typeof session.elevationGainM === 'number' ? statValue : statMuted}>
              {typeof session.elevationGainM === 'number' ? formatMetres(session.elevationGainM) : t('tracker.foot.notGiven')}
            </dd>
          </div>
        </dl>
      ) : bouldering ? (
        <dl className="grid max-w-2xl grid-cols-3 gap-3">
          <div className={statBox}>
            <dt className={statLabel}>{t('tracker.bouldering.sends')}</dt>
            <dd className={statValue}>{session.sends}</dd>
          </div>
          <div className={statBox}>
            <dt className={statLabel}>{t('tracker.bouldering.hardest')}</dt>
            <dd className={statValue}>{session.hardestSend ? gradeLabel(t, system, session.hardestSend) : '–'}</dd>
          </div>
          <div className={statBox}>
            <dt className={statLabel}>{t('tracker.bouldering.flashes')}</dt>
            <dd className={statValue}>{session.flashes}</dd>
          </div>
        </dl>
      ) : (
        <dl className="grid max-w-2xl grid-cols-3 gap-3">
          <div className={statBox}>
            <dt className={statLabel}>{t('tracker.log.statSets')}</dt>
            <dd className={statValue}>{session.setsDone}</dd>
          </div>
          <div className={statBox}>
            <dt className={statLabel}>{t('tracker.log.statLifted')}</dt>
            <dd className={statValue}>{formatVolume(session.volumeKg)}</dd>
          </div>
          <div className={statBox}>
            <dt className={statLabel}>{t('tracker.log.statLength')}</dt>
            <dd className={session.endedAt ? statValue : statMuted}>{length}</dd>
          </div>
        </dl>
      )}

      {bouldering && session.climbRecord && (
        <div className={`${recordCard} max-w-2xl`}>
          <p className="font-medium text-slate-900 dark:text-white">{t('tracker.bouldering.newHardest')}</p>
          <p className="mt-1 font-display text-3xl font-semibold text-slate-900 dark:text-white">{gradeLabel(t, system, session.climbRecord.grade)}</p>
          <p className="mt-1 text-sm font-semibold text-amber-800 dark:text-amber-300">
            {t('tracker.bouldering.previousBest', { grade: gradeLabel(t, system, session.climbRecord.previousBest) })}
          </p>
        </div>
      )}
      {session.records.length > 0 && (
        <ul className="max-w-2xl space-y-3">
          {session.records.map((record) => (
            <li key={record.exerciseId} className={recordCard}>
              <p className="font-medium text-slate-900 dark:text-white">{exerciseName(record.exerciseId, record.name)}</p>
              <p className="mt-1 font-display text-3xl font-semibold text-slate-900 tabular-nums dark:text-white">
                {t('tracker.dashboard.setValue', { weight: formatKg(record.weightKg), reps: record.reps })}
              </p>
              <p className="mt-1 text-sm font-semibold text-amber-800 dark:text-amber-300">{recordGain(record)}</p>
            </li>
          ))}
        </ul>
      )}

      {sportOnes.length > 0 && (
        <ul className="max-w-2xl space-y-3">
          {sportOnes.map((record) => (
            <li key={record.kind} className={recordCard}>
              <p className="font-medium text-slate-900 dark:text-white">{t(`tracker.foot.records.${record.kind}`)}</p>
              <p className="mt-1 font-display text-3xl font-semibold text-slate-900 tabular-nums dark:text-white">{sportRecordValue(record.kind, record.value)}</p>
              <p className="mt-1 text-sm font-semibold text-amber-800 dark:text-amber-300">{sportRecordGain(t, record)}</p>
            </li>
          ))}
        </ul>
      )}

      {onFoot && route.status === 'ready' && (
        <>
          <ElevationProfile points={route.route.points} type={session.type === 'hike' ? 'hike' : 'run'} />
          <SplitsTable
            splits={route.route.splits}
            type={session.type === 'hike' ? 'hike' : 'run'}
            hasHeights={route.route.points.every((point) => point[2] !== null)}
          />
        </>
      )}

      {onFoot || activity || trained ? null : bouldering ? (
        <section aria-labelledby="problems-title" className="max-w-2xl">
          <h2 id="problems-title" className={sectionTitle}>
            {t('tracker.session.problems', { count: climbs.length })}
          </h2>
          <ProblemList climbs={climbs} system={system} />
        </section>
      ) : (
        <section aria-labelledby="exercises-title" className="max-w-2xl">
          <h2 id="exercises-title" className={sectionTitle}>
            {t('tracker.session.exercises', { count: session.exercises.length })}
          </h2>
          <ol className="mt-2 space-y-3">
            {session.exercises.map((exercise) => (
              <li key={exercise.exerciseId} className={`${plainTile} p-4`}>
                <p className="font-medium text-slate-900 dark:text-white">{exerciseName(exercise.exerciseId, exercise.name)}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t(`tracker.equipment.${exercise.equipment}`)}</p>
                <ol className="mt-3 space-y-1">
                  {exercise.sets.map((set, index) => (
                    <li key={index} className="flex items-center gap-3 text-sm">
                      <span className="flex w-8 shrink-0 justify-center font-semibold text-slate-500 dark:text-slate-400">
                        {set.isRecord ? (
                          <span className={recordBadge}>
                            <span aria-hidden="true">{t('tracker.log.recordShort')}</span>
                            <span className="sr-only">{t('tracker.log.record')}</span>
                          </span>
                        ) : (
                          <>
                            <span aria-hidden="true">{index + 1}</span>
                            <span className="sr-only">{t('tracker.session.setNumber', { number: index + 1 })}</span>
                          </>
                        )}
                      </span>
                      <span className="font-display font-semibold text-slate-900 tabular-nums dark:text-white">
                        {t('tracker.dashboard.setValue', { weight: formatKg(set.weightKg), reps: set.reps })}
                      </span>
                    </li>
                  ))}
                </ol>
                {exercise.note && <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">{exercise.note}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}

      {session.note && (
        <section aria-labelledby="note-title" className="max-w-2xl">
          <h2 id="note-title" className={sectionTitle}>
            {t('tracker.log.sessionNote')}
          </h2>
          <p className="mt-2 leading-relaxed whitespace-pre-line text-slate-900 dark:text-white">{session.note}</p>
        </section>
      )}

      <section aria-labelledby="who-sees" className={`${plainTile} max-w-2xl p-5`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 id="who-sees" className="font-sans text-base font-semibold text-slate-900 dark:text-white">
            {t('tracker.log.whoSees')}
          </h2>
          <p aria-live="polite" className="text-sm">
            {visibilityStatus === 'saving' && <span className="text-slate-500 dark:text-slate-400">{t('tracker.settings.saving')}</span>}
            {visibilityStatus === 'saved' && <span className="text-accent-700 dark:text-accent-400">{t('tracker.settings.saved')}</span>}
          </p>
        </div>
        <VisibilityChoice
          labelledBy="who-sees"
          value={session.visibility}
          type={session.type}
          disabled={visibilityStatus === 'saving'}
          onChange={(next) => changeVisibility(session, next)}
        />
        {visibilityError && (
          <p role="alert" className={`mt-2 ${formError}`}>
            {visibilityError}
          </p>
        )}
      </section>

      {/* Who gave it kudos: other members, from the Community, your page or a place's page */}
      <SessionKudos givers={session.kudos ?? []} visibility={session.visibility} />

      <section aria-labelledby="comments-title" className="max-w-2xl">
        <h2 id="comments-title" className={sectionTitle}>
          {t('tracker.session.comments')}
        </h2>
        {session.comments.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t('tracker.session.noComments')}</p>
        ) : (
          <ul className={`${plainTile} mt-2 divide-y divide-slate-200 dark:divide-slate-800`}>
            {session.comments.map((item) => (
              <li key={item.id} className="py-3 pr-2 pl-4">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="leading-relaxed whitespace-pre-line text-slate-900 dark:text-white">{item.text}</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {dayLabel(item.createdAt)} · {formatTime(item.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={t('tracker.session.deleteComment')}
                    onClick={() => setConfirmComment(item.id)}
                    className={`${rowIconButton} -mt-1`}
                  >
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 6h18" />
                      <path d="M8 6V4h8v2" />
                      <path d="M19 6l-1 14H6L5 6" />
                    </svg>
                  </button>
                </div>
                {confirmComment === item.id && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 pr-2">
                    <span className="text-sm text-slate-900 dark:text-white">{t('tracker.session.deleteCommentConfirm')}</span>
                    <button type="button" onClick={() => removeComment(session, item.id)} className={secondaryButton}>
                      {t('tracker.session.deleteYes')}
                    </button>
                    <button type="button" autoFocus onClick={() => setConfirmComment(null)} className={secondaryButton}>
                      {t('tracker.session.deleteNo')}
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={(event) => submitComment(event, session)} className="mt-4">
          <label htmlFor="new-comment" className={fieldLabel}>
            {t('tracker.session.commentLabel')}
          </label>
          <textarea
            id="new-comment"
            rows={2}
            maxLength={1000}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder={t('tracker.session.commentPlaceholder')}
            className={textInput}
          />
          {commentError && (
            <p role="alert" className={`mt-2 ${formError}`}>
              {commentError}
            </p>
          )}
          <button type="submit" disabled={commenting || comment.trim() === ''} className={`${accentButton} mt-3`}>
            {commenting ? t('tracker.session.adding') : t('tracker.session.addComment')}
          </button>
        </form>
      </section>

      <div className="flex max-w-2xl flex-wrap items-center gap-3 border-t border-slate-200 pt-6 dark:border-slate-800">
        {trained && session.trainedAs === 'activity' ? (
          // A sport's form opens straight away; the others have one more choice on the log page
          <button
            type="button"
            disabled={startingActivity !== null}
            onClick={() => startActivity(session.sport ?? 'other', session.ownActivity ?? null, localDay(new Date(session.startedAt)))}
            className={secondaryButton}
          >
            {startingActivity ? t('tracker.log.starting') : t('tracker.start.trained.addDetails')}
          </button>
        ) : trained ? (
          <Link
            to={`/dashboard/log?day=${localDay(new Date(session.startedAt))}${session.trainedAs ? `&kind=${session.trainedAs}` : ''}`}
            className={secondaryButton}
          >
            {t('tracker.start.trained.addDetails')}
          </Link>
        ) : (
          <Link to={`/dashboard/sessions/${session.id}/edit`} className={secondaryButton}>
            {t('tracker.session.edit')}
          </Link>
        )}
        {confirmDelete ? (
          <div className="w-full rounded-xl bg-red-50 p-4 dark:bg-red-950/40">
            <p className="text-sm text-slate-900 dark:text-white">{t('tracker.session.deleteConfirm')}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" disabled={deleting} onClick={() => remove(session)} className={secondaryButton}>
                {deleting ? t('tracker.session.deleting') : t('tracker.session.deleteYes')}
              </button>
              <button type="button" autoFocus onClick={() => setConfirmDelete(false)} className={secondaryButton}>
                {t('tracker.session.deleteNo')}
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmDelete(true)} className={dangerLink}>
            {t('tracker.session.delete')}
          </button>
        )}
        {deleteError && (
          <p role="alert" className={`w-full ${formError}`}>
            {deleteError}
          </p>
        )}
      </div>
    </div>
  )
}
