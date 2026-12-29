import { useId, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { OwnSession } from '../../hooks/useOwnSession'
import { useInView } from '../../hooks/useInView'
import { useIsDark } from '../../hooks/useIsDark'
import { activityLine } from '../../lib/activityStats'
import { exerciseName } from '../../lib/builtInNames'
import { pictureUrl } from '../../lib/island/map'
import { stopPicture } from '../../lib/island/stops'
import { sessionStats } from '../../lib/sessionStats'
import {
  dayLabel,
  formatKg,
  formatMinutes,
  formatTime,
  gradeLabel,
  isOnFoot,
  kindName,
  localDay,
  minutesBetween,
  placeName,
  sessionTitle,
  shortSet,
  sportRecordGain,
  sportRecords,
  sportRecordValue,
  type SessionDetail,
} from '../../lib/tracker'
import GardenPip from '../island/GardenPip'
import MemberAvatar from '../publicTracker/MemberAvatar'
import ScenePip from '../scene/ScenePip'
import GameList from '../tracker/activity/GameList'
import ElevationProfile from '../tracker/ElevationProfile'
import ProblemList from '../tracker/ProblemList'
import RouteMapCard from '../tracker/RouteMapCard'
import ShareIcon from '../tracker/ShareIcon'
import SplitsTable from '../tracker/SplitsTable'
import VisibilityChoice from '../tracker/VisibilityChoice'

// Your saved session on phones and tablets (Part 157): one stop of History's trail, close up. A round sign shows the place on
// the island you trained at, Pip waits by the finish flag, and everything about the session is on wooden boards down the
// hill. Tablets have the boards in two columns.
export default function SessionStop({ own }: { own: OwnSession }) {
  const { t } = useTranslation()
  const night = useIsDark()
  const pipRef = useRef<HTMLDivElement>(null)
  const { visible } = useInView(pipRef)
  const { session, missing, loadError, history } = own
  const problem = missing ? t('tracker.session.notFound') : loadError
  const length = session?.endedAt ? formatMinutes(minutesBetween(session.startedAt, session.endedAt)) : t('tracker.log.noLength')

  return (
    <div className="stop">
      <meta name="robots" content="noindex" />
      <div aria-hidden="true" className="stop-hill" />
      <Link to={history} className="scene-back stop-corner">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
        <span>{t('tracker.session.back')}</span>
      </Link>
      {session && (
        <Link to={`/dashboard/sessions/${session.id}/share`} className="scene-add stop-corner">
          <ShareIcon />
          <span>{t('tracker.share.button')}</span>
        </Link>
      )}
      {session && (
        <div className="stop-place">
          <img src={pictureUrl(stopPicture(session), night)} alt="" draggable={false} />
        </div>
      )}
      <div ref={pipRef} className="stop-pip">
        {session?.type === 'gym' ? <ScenePip move="lift" className="size-full" /> : <GardenPip visible={visible} className="relative size-full" />}
      </div>

      <header className="wood-board stop-sign">
        {session ? (
          <>
            <p>{kindName(session)}</p>
            <h1>{sessionTitle(session)}</h1>
            <p>{session.type === 'trained' ? dayLabel(session.startedAt) : `${dayLabel(session.startedAt)} · ${formatTime(session.startedAt)} · ${length}`}</p>
            {session.place && <p>{placeName(session.place)}</p>}
          </>
        ) : (
          <h1>{t('tracker.session.title')}</h1>
        )}
      </header>

      {session ? (
        <div className="stop-boards">
          <Done own={own} session={session} />
          <Rest own={own} session={session} />
        </div>
      ) : problem ? (
        <p role="alert" className="scene-note scene-problem mt-4 max-w-[calc(100%-2rem)]">
          {problem}
        </p>
      ) : (
        <div aria-live="polite" className="scene-note mt-4 max-w-[calc(100%-2rem)]">
          <p>{t('tracker.session.loading')}</p>
          <p className="mt-1 text-[13px]">{t('auth.wakeNote')}</p>
        </div>
      )}
    </div>
  )
}

type Part = { own: OwnSession; session: SessionDetail }

// The first column: the map, the numbers with their records, and the exercises, problems or games
function Done({ own, session }: Part) {
  const { t } = useTranslation()
  const { route, retryRoute, recordGain } = own
  const onFoot = isOnFoot(session.type)
  const kind = session.type === 'hike' ? 'hike' : 'run'
  const system = session.gradeSystem ?? 'bumpDots'
  const stats = sessionStats(t, session)
  const line = session.type === 'activity' ? activityLine(t, session) : ''
  const games = session.details?.games ?? []
  const sports = sportRecords(session)

  return (
    <div className="stop-column">
      {onFoot && route.status === 'ready' && (
        <div className="stop-map cream">
          <RouteMapCard sessionId={session.id} points={route.route.points} type={kind} />
        </div>
      )}
      {onFoot && route.status === 'loading' && (
        <Board>
          <p className="flex h-64 items-center justify-center font-sans text-sm sm:h-80">{t('tracker.foot.route.loading')}</p>
        </Board>
      )}
      {onFoot && route.status === 'failed' && (
        <Board>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-sans text-sm">{t('tracker.foot.route.failed')}</p>
            <button type="button" onClick={retryRoute} className="clay-button">
              {t('app.tryAgain')}
            </button>
          </div>
        </Board>
      )}

      {/* "I trained today" has no numbers */}
      {stats.length > 0 && (
        <Board>
          <dl className={`grid gap-2 ${stats.length % 2 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {stats.map(({ label, value }) => (
              <div key={label} className="stop-number">
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {line && <p className="mt-3 font-sans text-sm font-medium">{line}</p>}
          {(session.climbRecord || session.records.length > 0 || sports.length > 0) && (
            <ul className="mt-2 space-y-2">
              {session.climbRecord && (
                <Medal
                  name={t('tracker.bouldering.newHardest')}
                  value={gradeLabel(t, system, session.climbRecord.grade)}
                  gain={t('tracker.bouldering.previousBest', { grade: gradeLabel(t, system, session.climbRecord.previousBest) })}
                />
              )}
              {session.records.map((record) => (
                <Medal
                  key={record.exerciseId}
                  name={exerciseName(record.exerciseId, record.name)}
                  value={t('tracker.dashboard.setValue', { weight: formatKg(record.weightKg), reps: record.reps })}
                  gain={recordGain(record)}
                />
              ))}
              {sports.map((record) => (
                <Medal
                  key={record.kind}
                  name={t(`tracker.foot.records.${record.kind}`)}
                  value={sportRecordValue(record.kind, record.value)}
                  gain={sportRecordGain(t, record)}
                />
              ))}
            </ul>
          )}
        </Board>
      )}
      {onFoot && route.status === 'ready' && (
        <Board bare>
          <ElevationProfile points={route.route.points} type={kind} />
        </Board>
      )}

      {session.exercises.length > 0 && (
        <Board title={t('tracker.session.exercises', { count: session.exercises.length })}>
          <ol>
            {session.exercises.map((exercise) => (
              <li key={exercise.exerciseId} className="border-t border-slate-200 py-3 first:border-t-0 first:pt-0 last:pb-0">
                <p className="text-base leading-snug font-bold wrap-anywhere">
                  {exerciseName(exercise.exerciseId, exercise.name)}{' '}
                  <span className="ml-1 font-sans text-xs font-medium text-slate-500">{t(`tracker.equipment.${exercise.equipment}`)}</span>
                </p>
                <ol className="stop-sets" data-wide={exercise.sets.some((set) => shortSet(set.weightKg, set.reps).length > 11 + (set.isRecord ? 0 : 1)) || undefined}>
                  {exercise.sets.map((set, index) => (
                    <li key={index} data-best={set.isRecord || undefined}>
                      <small>
                        <span aria-hidden="true">{set.isRecord ? t('tracker.log.recordShort') : index + 1}</span>
                        <span className="sr-only">{set.isRecord ? t('tracker.log.record') : t('tracker.session.setNumber', { number: index + 1 })}</span>
                      </small>
                      <span aria-hidden="true">{shortSet(set.weightKg, set.reps)}</span>
                      <span className="sr-only">{t('tracker.dashboard.setValue', { weight: formatKg(set.weightKg), reps: set.reps })}</span>
                    </li>
                  ))}
                </ol>
                {exercise.note && <p className="mt-2 font-sans text-sm whitespace-pre-line text-slate-600 wrap-anywhere">{exercise.note}</p>}
              </li>
            ))}
          </ol>
        </Board>
      )}
      {session.climbs.length > 0 && (
        <Board title={t('tracker.session.problems', { count: session.climbs.length })}>
          <ProblemList climbs={session.climbs.map((climb, index) => ({ ...climb, id: String(index), note: climb.note ?? '' }))} system={system} />
        </Board>
      )}
      {games.length > 0 && (
        <Board title={t('tracker.activity.games')}>
          <GameList games={games} />
        </Board>
      )}
    </div>
  )
}

// The second column: a run's splits, your note, who can see it, its kudos and comments, and changing or deleting it
function Rest({ own, session }: Part) {
  const { t } = useTranslation()
  const { route, visibilityStatus, visibilityError } = own
  const givers = session.kudos ?? []
  const seesId = useId()
  const noteId = useId()

  return (
    <div className="stop-column">
      {isOnFoot(session.type) && route.status === 'ready' && (
        <Board bare>
          <SplitsTable
            splits={route.route.splits}
            type={session.type === 'hike' ? 'hike' : 'run'}
            hasHeights={route.route.points.every((point) => point[2] !== null)}
          />
        </Board>
      )}
      {session.note && (
        <section aria-labelledby={noteId} className="stop-paper">
          <h2 id={noteId}>{t('tracker.log.sessionNote')}</h2>
          <p>{session.note}</p>
        </section>
      )}

      <Board
        title={t('tracker.log.whoSees')}
        titleId={seesId}
        side={
          <span aria-live="polite">
            {visibilityStatus === 'saving' && t('tracker.settings.saving')}
            {visibilityStatus === 'saved' && t('tracker.settings.saved')}
          </span>
        }
      >
        <div className="-mt-3">
          <VisibilityChoice
            labelledBy={seesId}
            value={session.visibility}
            type={session.type}
            disabled={visibilityStatus === 'saving'}
            onChange={(next) => own.changeVisibility(session, next)}
          />
        </div>
        {visibilityError && <Problem>{visibilityError}</Problem>}
      </Board>

      <Board title={t('community.kudos')} side={givers.length > 0 && t('community.kudosCount', { count: givers.length })}>
        {givers.length === 0 ? (
          <p className="font-sans text-sm text-slate-600">{session.visibility === 'private' ? t('community.kudosPrivate') : t('community.noKudos')}</p>
        ) : (
          <ul className={givers.length > 4 ? 'grid grid-cols-2 gap-x-3 gap-y-1' : 'flex flex-wrap gap-x-4 gap-y-1'}>
            {givers.map((giver, index) => {
              const who = (
                <>
                  <MemberAvatar name={giver.name} avatar={giver.avatar} size="sm" />
                  <span className="truncate">{giver.name ?? t('publicTracker.aMember')}</span>
                </>
              )
              const row = 'flex min-h-11 max-w-full items-center gap-2 font-sans text-sm font-semibold'
              return (
                // Givers have no id here, and the list only changes when the page loads again, so the position is a fine key
                <li key={index} className="max-w-full min-w-0">
                  {giver.handle ? (
                    <Link to={`/u/${giver.handle}`} className={`${row} underline-offset-4 hover:underline`}>
                      {who}
                    </Link>
                  ) : (
                    <span className={row}>{who}</span>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </Board>

      <Comments own={own} session={session} />
      <Change own={own} session={session} />
    </div>
  )
}

function Comments({ own, session }: Part) {
  const { t } = useTranslation()
  const { comment, commenting, confirmComment, setConfirmComment } = own
  const fieldId = useId()
  return (
    <Board title={t('tracker.session.comments')}>
      {session.comments.length === 0 ? (
        <p className="font-sans text-sm text-slate-600">{t('tracker.session.noComments')}</p>
      ) : (
        <ul className="space-y-2">
          {session.comments.map((item) => (
            <li key={item.id} className="stop-slip">
              <div className="flex items-start">
                <div className="min-w-0 flex-1 py-2.5">
                  <p className="whitespace-pre-line wrap-anywhere">{item.text}</p>
                  <small>
                    {dayLabel(item.createdAt)} · {formatTime(item.createdAt)}
                  </small>
                </div>
                <button
                  type="button"
                  aria-label={t('tracker.session.deleteComment')}
                  onClick={() => setConfirmComment(item.id)}
                  className="flex size-11 shrink-0 items-center justify-center text-slate-500 hover:text-slate-900"
                >
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 6h18" />
                    <path d="M8 6V4h8v2" />
                    <path d="M19 6l-1 14H6L5 6" />
                  </svg>
                </button>
              </div>
              {confirmComment === item.id && (
                <div className="flex flex-wrap items-center gap-2 pr-3 pb-3">
                  <span className="w-full text-sm">{t('tracker.session.deleteCommentConfirm')}</span>
                  <button type="button" onClick={() => own.removeComment(session, item.id)} className="clay-button text-red-800">
                    {t('tracker.session.deleteYes')}
                  </button>
                  <button type="button" autoFocus onClick={() => setConfirmComment(null)} className="clay-button">
                    {t('tracker.session.deleteNo')}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void own.submitComment(session)
        }}
        className="mt-3"
      >
        <label htmlFor={fieldId} className="sr-only">
          {t('tracker.session.commentLabel')}
        </label>
        <textarea
          id={fieldId}
          rows={2}
          maxLength={1000}
          value={comment}
          onChange={(event) => own.setComment(event.target.value)}
          placeholder={t('tracker.session.commentPlaceholder')}
          className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-sans text-base text-slate-900 placeholder:text-slate-500"
        />
        {own.commentError && <Problem>{own.commentError}</Problem>}
        <button type="submit" disabled={commenting || comment.trim() === ''} className="clay-button mt-2.5 w-full disabled:cursor-not-allowed disabled:opacity-60">
          {commenting ? t('tracker.session.adding') : t('tracker.session.addComment')}
        </button>
      </form>
    </Board>
  )
}

// Edit it, or add the details to an "I trained today", and delete it
function Change({ own, session }: Part) {
  const { t } = useTranslation()
  const { confirmDelete, setConfirmDelete, deleting, deleteError, startActivity, startingActivity } = own
  const day = localDay(new Date(session.startedAt))
  const main = 'clay-button clay-orange min-h-12! flex-1'
  return (
    <div>
      {confirmDelete ? (
        <Board>
          <p className="font-sans text-sm">{t('tracker.session.deleteConfirm')}</p>
          <div className="mt-3 flex gap-2.5">
            <button type="button" disabled={deleting} onClick={() => own.remove(session)} className="clay-button flex-1 text-red-800">
              {deleting ? t('tracker.session.deleting') : t('tracker.session.deleteYes')}
            </button>
            <button type="button" autoFocus onClick={() => setConfirmDelete(false)} className="clay-button flex-1">
              {t('tracker.session.deleteNo')}
            </button>
          </div>
          {deleteError && <Problem>{deleteError}</Problem>}
        </Board>
      ) : (
        <div className="flex gap-3">
          {session.type !== 'trained' ? (
            <Link to={`/dashboard/sessions/${session.id}/edit`} className={main}>
              {t('tracker.session.edit')}
            </Link>
          ) : session.trainedAs === 'activity' ? (
            // A sport's form opens straight away; the others have one more choice on the log page
            <button type="button" disabled={startingActivity !== null} onClick={() => startActivity(session.sport ?? 'other', session.ownActivity ?? null, day)} className={main}>
              {startingActivity ? t('tracker.log.starting') : t('tracker.start.trained.addDetails')}
            </button>
          ) : (
            <Link to={`/dashboard/log?day=${day}${session.trainedAs ? `&kind=${session.trainedAs}` : ''}`} className={main}>
              {t('tracker.start.trained.addDetails')}
            </Link>
          )}
          <button type="button" onClick={() => setConfirmDelete(true)} className="clay-button min-h-12! flex-1 text-red-800">
            {t('tracker.session.delete')}
          </button>
        </div>
      )}
    </div>
  )
}

type BoardProps = {
  title?: string
  titleId?: string
  side?: ReactNode // small words across from the title
  bare?: boolean // what's on it brings its own heading and box, which the board replaces
  children: ReactNode
}

function Board({ title, titleId, side, bare = false, children }: BoardProps) {
  const ownId = useId()
  const id = titleId ?? ownId
  const look = `wood-board stop-board cream ${bare ? 'stop-bare' : ''}`
  if (!title) return <div className={look}>{children}</div>
  return (
    <section aria-labelledby={id} className={look}>
      <div className="mb-2.5 flex items-baseline justify-between gap-3">
        <h2 id={id}>{title}</h2>
        {side && <span className="shrink-0 font-sans text-[13px] font-medium text-slate-500">{side}</span>}
      </div>
      {children}
    </section>
  )
}

function Medal({ name, value, gain }: { name: string; value: string; gain: string }) {
  const { t } = useTranslation()
  return (
    <li className="stop-medal">
      <span aria-hidden="true">{t('tracker.log.recordShort')}</span>
      <div>
        <small>{name}</small>
        <b>{value}</b>
      </div>
      <em>{gain}</em>
    </li>
  )
}

function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="scene-problem mt-2 font-sans text-sm">
      {children}
    </p>
  )
}
