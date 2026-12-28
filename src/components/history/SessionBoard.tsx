import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useIsDark } from '../../hooks/useIsDark'
import { useSessionDetails } from '../../hooks/useSessionDetails'
import { activityLine } from '../../lib/activityStats'
import { exerciseName } from '../../lib/builtInNames'
import { pictureUrl } from '../../lib/island/map'
import { stopPicture } from '../../lib/island/stops'
import { sessionStats } from '../../lib/sessionStats'
import {
  dayLabel,
  formatTime,
  gradeLabel,
  localDay,
  placeName,
  sessionTitle,
  shortSet,
  sportRecords,
  sportRecordValue,
  type SessionDetail,
  type SessionListItem,
} from '../../lib/tracker'
import { accentButton } from '../buttonStyles'
import ProblemStatusIcon, { type ProblemStatus } from '../publicTracker/ProblemStatusIcon'
import RouteOutline from '../tracker/RouteOutline'
import { recordBadge } from '../tracker/trackerStyles'

type Props = {
  id: number
  item: SessionListItem | null // from the list, if it's there: the top of the board shows before the details load
  history: string // History's address now, so its page can bring you back to this
}

const COLUMNS = ['', 'grid-cols-1', 'grid-cols-2', 'grid-cols-3', 'grid-cols-2']

// The wooden board beside the trail on computers (Part 146): the session you clicked, with the place you trained at,
// its numbers and what you did. Its own page has the rest: the map, your comments, sharing and who can see it.
export default function SessionBoard({ id, item, history }: Props) {
  const { t } = useTranslation()
  const night = useIsDark()
  const { details, error, gone, reload } = useSessionDetails(id)
  const session = details ?? item
  const page = `/dashboard/sessions/${id}`

  if (gone) {
    return (
      <aside aria-label={t('tracker.session.title')} className="session-board sign-wood sign-frame">
        <p role="alert" className="p-5">
          {t('tracker.session.notFound')}
        </p>
      </aside>
    )
  }

  if (!session) {
    return (
      <aside aria-label={t('tracker.session.title')} className="session-board sign-wood sign-frame">
        {error ? <Failed error={error} onRetry={reload} /> : <p className="p-5 text-(--sign-ink-2)">{t('tracker.session.loading')}</p>}
      </aside>
    )
  }

  const stats = sessionStats(t, session)
  const route = item?.routeOutline && item.routeOutline.length > 0 ? item.routeOutline : null
  const year = Number(localDay(new Date(session.startedAt)).slice(0, 4))
  const when = [
    dayLabel(session.startedAt) + (year === new Date().getFullYear() ? '' : `, ${year}`),
    session.type !== 'trained' && formatTime(session.startedAt),
    session.place && placeName(session.place),
    t(`tracker.visibility.${session.visibility}`),
  ].filter(Boolean)

  return (
    // the key: another session starts at the top again
    <aside key={id} aria-labelledby="board-title" className="session-board sign-wood sign-frame">
      <div className="session-board-body">
        <img src={pictureUrl(stopPicture(session), night)} alt="" draggable={false} className="session-board-picture" />
        <h2 id="board-title" className="mt-3 font-world text-[1.625rem] leading-tight font-extrabold wrap-anywhere">
          {sessionTitle(session)}
        </h2>
        <p className="mt-1 text-sm text-(--sign-ink-2)">{when.join(' · ')}</p>
        {stats.length > 0 && (
          <dl className={`mt-3.5 grid gap-2 ${COLUMNS[stats.length]}`}>
            {stats.map(({ label, value }) => (
              <div key={label} className="flex min-w-0 flex-col-reverse justify-end rounded-xl bg-(--sign-pressed) px-3 py-2">
                <dt className="text-xs text-(--sign-ink-2)">{label}</dt>
                <dd className="truncate font-world text-lg font-extrabold">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {route && (
          <div className="mt-2 h-28 rounded-xl bg-(--sign-pressed) p-2">
            <RouteOutline
              pieces={route}
              type={session.type === 'hike' ? 'hike' : 'run'}
              label={t('publicTracker.routeOutline')}
              className={`size-full ${session.type === 'hike' ? 'text-violet-700!' : 'text-sky-700!'}`}
            />
          </div>
        )}
        {details ? <Details session={details} /> : error ? <Failed error={error} onRetry={reload} /> : <Waiting />}
      </div>
      <div className="flex gap-2.5 px-4 pt-3 pb-4">
        <Link to={page} state={{ history }} className={`${accentButton} min-h-12 flex-1`}>
          {t('tracker.session.open')}
        </Link>
        {/* "I trained today" has nothing to edit: its page offers to add details */}
        {session.type !== 'trained' && (
          <Link to={`${page}/edit`} className="inline-flex min-h-12 flex-1 items-center justify-center rounded-xl bg-(--sign-pressed) px-4 text-sm font-semibold hover:brightness-95">
            {t('tracker.session.edit')}
          </Link>
        )}
      </div>
    </aside>
  )
}

// What you did: the exercises with their heaviest set, the problems, the games or the records, then your note
function Details({ session }: { session: SessionDetail }) {
  const { t } = useTranslation()
  const system = session.gradeSystem ?? 'bumpDots'
  const line = session.type === 'activity' ? activityLine(t, session) : ''
  const games = session.details?.games ?? []

  return (
    <>
      {line && <p className="mt-3 text-sm font-medium">{line}</p>}
      {session.exercises.length > 0 && (
        <ul className="mt-2">
          {session.exercises.map((exercise) => {
            const done = exercise.sets.filter((set) => set.done)
            const best = [...done].sort((a, b) => b.weightKg - a.weightKg || b.reps - a.reps).at(0)
            return (
              <Row
                key={exercise.exerciseId}
                name={exerciseName(exercise.exerciseId, exercise.name)}
                small={t('tracker.log.setCount', { count: done.length })}
                record={done.some((set) => set.isRecord)}
              >
                {best ? shortSet(best.weightKg, best.reps) : '–'}
              </Row>
            )
          })}
        </ul>
      )}
      {session.climbs.length > 0 && (
        <ul aria-label={t('publicTracker.problems')} className="mt-3 flex flex-wrap gap-1.5">
          {session.climbs.map((climb, index) => {
            const status: ProblemStatus = climb.isFlash ? 'flash' : climb.sent ? 'sent' : 'project'
            return (
              // The problems never change order here, so their place is a fine key
              <li
                key={index}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold ${climb.sent ? 'bg-accent-700 text-white' : 'bg-(--sign-pressed)'}`}
              >
                <span aria-hidden="true">{climb.grade}</span>
                <ProblemStatusIcon status={status} />
                <span className="sr-only">
                  {gradeLabel(t, system, climb.grade)}, {t(`publicTracker.status.${status}`)}
                </span>
              </li>
            )
          })}
        </ul>
      )}
      {(session.climbRecord || sportRecords(session).length > 0) && (
        <ul className="mt-2">
          {session.climbRecord && (
            <Row name={t('tracker.bouldering.newHardest')} record>
              {gradeLabel(t, system, session.climbRecord.grade)}
            </Row>
          )}
          {sportRecords(session).map(({ kind, value }) => (
            <Row key={kind} name={t(`tracker.foot.records.${kind}`)} record>
              {sportRecordValue(kind, value)}
            </Row>
          ))}
        </ul>
      )}
      {games.length > 0 && (
        <ol aria-label={t('tracker.activity.games')} className="mt-2">
          {games.map((game, index) => (
            <Row key={index} name={t('tracker.activity.gameNumber', { number: index + 1 })}>
              {game.you}–{game.them}
            </Row>
          ))}
        </ol>
      )}
      {session.note && <p className="mt-3 rounded-xl bg-(--sign-pressed) px-3 py-2.5 text-sm leading-relaxed whitespace-pre-line wrap-anywhere">{session.note}</p>}
    </>
  )
}

function Row({ name, small, record = false, children }: { name: string; small?: string; record?: boolean; children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <li className="flex min-h-10 items-center gap-2 border-t border-(--sign-pressed) py-1.5 text-sm first:border-t-0">
      <span className="min-w-0 flex-1">
        <span className="font-semibold">{name}</span>
        {small && <span className="ml-2 text-xs whitespace-nowrap text-(--sign-ink-2)">{small}</span>}
      </span>
      {record && (
        <span className={`${recordBadge} h-5!`}>
          <span aria-hidden="true">{t('tracker.log.recordShort')}</span>
          <span className="sr-only">{t('tracker.log.record')}</span>
        </span>
      )}
      <span className="shrink-0 font-world font-bold whitespace-nowrap">{children}</span>
    </li>
  )
}

// Where the details will be
function Waiting() {
  const { t } = useTranslation()
  return (
    <div className="mt-4 space-y-3 motion-safe:animate-pulse">
      <p className="sr-only">{t('tracker.session.loading')}</p>
      {['w-full', 'w-5/6', 'w-2/3'].map((width) => (
        <div key={width} className={`h-5 rounded-md bg-(--sign-pressed) ${width}`} />
      ))}
    </div>
  )
}

function Failed({ error, onRetry }: { error: string; onRetry: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="mt-3 space-y-2 rounded-xl p-1 text-sm">
      <p role="alert">{error}</p>
      <button type="button" onClick={onRetry} className="inline-flex min-h-11 items-center rounded-xl bg-(--sign-pressed) px-4 font-semibold">
        {t('app.tryAgain')}
      </button>
    </div>
  )
}
