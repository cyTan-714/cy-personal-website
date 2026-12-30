import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { authorPage, describeSetValues, shownInFull, type PublicSession, type SessionAuthor, type Viewer } from '../../lib/publicTracker'
import { activityLine, activityStats } from '../../lib/activityStats'
import { exerciseName } from '../../lib/builtInNames'
import {
  formatDay,
  formatKm,
  formatMetres,
  formatMinutes,
  formatPace,
  formatVolume,
  gradeLabel,
  isOnFoot,
  minutesBetween,
  sportRecordValue,
  sportRecords,
  placeName,
  secondsBetween,
  sessionKind,
  sessionTitle,
} from '../../lib/tracker'
import { tile } from '../layoutStyles'
import RouteOutline from '../tracker/RouteOutline'
import SessionTypeIcon from '../tracker/SessionTypeIcon'
import VisibilityPill from '../tracker/VisibilityPill'
import MemberAvatar from './MemberAvatar'
import ProblemChips from './ProblemChips'

type Props = {
  session: PublicSession
  viewer: Viewer
  author?: SessionAuthor // who logged it, where the sessions are from everyone (a place's page)
  isYours?: boolean // your own session: the author shows as "You"
  showPlace?: boolean // false on the place's own page, where it would only repeat the page's name
  header?: ReactNode // above the session: who it's by, in the Community feed
  footer?: ReactNode // under the session, on the right: the Kudos button
  startOpen?: boolean // its details show, with no button to hide them: it's the only session there
  look?: 'tile' | 'world' // 'world' on the public tracker page: a card in CY's World
}

const badge =
  'inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-400/10 dark:text-amber-300'
const statLabel = 'text-xs text-slate-500 dark:text-slate-400'
const statValue = 'font-display text-2xl font-semibold text-slate-900 dark:text-white'
// A quiet text button; -ml-3 lines its words up with the card's text while the 44px target stays
const detailsButton =
  '-ml-3 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
const metaLink =
  'font-medium text-slate-700 underline decoration-slate-300 underline-offset-2 hover:text-slate-900 dark:text-slate-300 dark:decoration-slate-600 dark:hover:text-white'

// The arrow on Show details, pointing up once the details are open
function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`motion-safe:transition-transform ${open ? 'rotate-180' : ''}`}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

// A star, for a new personal record of either kind
function StarIcon() {
  return (
    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
      <path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  )
}

// Who logged a session, with their little round picture in the line. The site owner's name links to
// the tracker page, which is their log, and a member with a handle links to their page; anyone else's
// name is plain.
function AuthorName({ author, isYours }: { author: SessionAuthor; isYours: boolean }) {
  const { t } = useTranslation()
  const name = isYours ? t('community.you') : (author.name ?? t('publicTracker.aMember'))
  const page = authorPage(author)
  return (
    <span className="whitespace-nowrap">
      <MemberAvatar name={author.name} avatar={author.avatar} size="xs" />{' '}
      {page ? (
        <Link to={page} className={metaLink}>
          {name}
        </Link>
      ) : (
        <span className="font-medium text-slate-700 dark:text-slate-300">{name}</span>
      )}
    </span>
  )
}

// One session in the feed. Shown in full, a gym session lists its exercises and sets, with a PR mark
// where it beat the best before it, and a bouldering session its problems; otherwise it shows only its
// totals. A run or hike shows its distance, pace and climb either way; in full, also its records and
// its route's outline, cut the way the API cuts it for others (privacy zones, and the first and last
// 200 m unless its author shows them). A public session needs no label; the others say who they're
// shared with. The place links to the place's own page.
// A card shown in full starts closed, looking like the summary card (totals and badges), so a page of
// sessions stays short; Show details opens the sets, problems, run records and route outline. Each
// card opens on its own and nothing is remembered.
// The session-… class names do nothing by themselves: world-session in index.css uses them to lay a wide
// card out as one row.
export default function FeedCard({ session, viewer, author, isYours = false, showPlace = true, header, footer, startOpen = false, look = 'tile' }: Props) {
  const { t } = useTranslation()
  const gym = session.type === 'gym'
  const onFoot = isOnFoot(session.type)
  const activity = session.type === 'activity'
  const full = shownInFull(session.visibility, viewer)
  const sportOnes = full ? sportRecords(session) : [] // a run's, hike's, swim's or ride's
  const seconds = session.endedAt ? secondsBetween(session.startedAt, session.endedAt) : 0
  const system = session.gradeSystem ?? 'bumpDots'
  const recordIds = new Set(session.records.map((record) => record.exerciseId))
  const duration = session.endedAt ? formatMinutes(minutesBetween(session.startedAt, session.endedAt)) : null
  const place = showPlace ? session.place : null
  const newPr = full && ((gym && session.records.length > 0) || sportOnes.length > 0)
  const firstGrade = full ? session.climbRecord : null
  const label = session.visibility !== 'public'
  const outline = full && onFoot ? (session.routeOutline ?? []) : []
  const [open, setOpen] = useState(false)
  // Only a card with more than its totals to show gets the button: a run with no route or records doesn't
  const expandable = !startOpen && full && (gym || session.type === 'bouldering' || outline.length > 0 || sportOnes.length > 0)
  const details = full && (open || !expandable)

  return (
    <article className={look === 'world' ? 'world-session' : `${tile} p-6`}>
      {header && <div className="mb-4 border-b border-slate-100 pb-4 dark:border-slate-800">{header}</div>}
      {/* The badges sit under the title on a phone, so the date and place keep the width, and on the
          right from sm up */}
      <div className="session-head grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
        <SessionTypeIcon type={sessionKind(session)} sport={session.sport} ownActivity={session.ownActivity} className="session-icon size-11" />
        <div className="session-title min-w-0">
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">{sessionTitle(session)}</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {author && (
              <>
                <AuthorName author={author} isYours={isYours} />
                {' · '}
              </>
            )}
            {/* The day and the length each stay on one line, so a long line breaks between the parts */}
            <span className="whitespace-nowrap">{formatDay(session.startedAt)}</span>
            {duration && (
              <>
                {' · '}
                <span className="whitespace-nowrap">{duration}</span>
              </>
            )}
            {place && (
              <>
                {' · '}
                <Link to={`/places/${place.slug}`} className={metaLink}>
                  {placeName(place)}
                </Link>
              </>
            )}
          </p>
        </div>
        {(newPr || firstGrade || label) && (
          <div className="session-badges col-start-2 flex flex-wrap gap-1.5 sm:col-start-3 sm:row-start-1 sm:flex-col sm:items-end sm:self-start">
            {newPr && (
              <span className={badge}>
                <StarIcon />
                {t('publicTracker.newPr')}
              </span>
            )}
            {firstGrade && (
              <span className={badge}>
                <StarIcon />
                {t('publicTracker.firstGrade', { grade: gradeLabel(t, system, firstGrade.grade) })}
              </span>
            )}
            {label && <VisibilityPill visibility={session.visibility} />}
          </div>
        )}
      </div>

      {details && outline.length > 0 && (
        <div className={`mt-4 h-32 rounded-[14px] p-2.5 sm:h-40 ${session.type === 'hike' ? 'bg-violet-50 dark:bg-violet-400/10' : 'bg-sky-50 dark:bg-sky-400/10'}`}>
          <RouteOutline
            pieces={outline}
            type={session.type === 'hike' ? 'hike' : 'run'}
            label={t('publicTracker.routeOutline')}
            strokeWidth={3.5}
            className="h-full w-full"
          />
        </div>
      )}

      {details && gym && (
        <>
          <table className="mt-4 w-full text-sm tabular-nums">
            <caption className="sr-only">{t('publicTracker.exercisesAndSets')}</caption>
            <tbody>
              {session.exercises.map((exercise, index) => (
                <tr key={`${exercise.exerciseId}-${index}`} className="border-t border-slate-100 dark:border-slate-800">
                  <th scope="row" className="py-2.5 pr-3 text-left align-top font-medium break-keep text-slate-900 dark:text-white">
                    {exerciseName(exercise.exerciseId, exercise.name)}
                  </th>
                  <td className="py-2.5 text-right align-top text-slate-700 dark:text-slate-300">
                    {describeSetValues(exercise.sets)}
                    {recordIds.has(exercise.exerciseId) && (
                      <>
                        <span
                          aria-hidden="true"
                          className="ml-1.5 rounded-md bg-amber-50 px-1.5 py-px text-[11px] font-semibold text-amber-800 dark:bg-amber-400/10 dark:text-amber-300"
                        >
                          {t('publicTracker.pr')}
                        </span>
                        <span className="sr-only">, {t('publicTracker.prLong')}</span>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
            {t('tracker.log.setCount', { count: session.setsDone })} ·{' '}
            <strong className="font-semibold text-slate-900 dark:text-white">{formatVolume(session.volumeKg)}</strong> {t('publicTracker.lifted')}
          </p>
        </>
      )}

      {onFoot && (
        <dl className="session-totals mt-4 flex flex-wrap gap-x-7 gap-y-2">
          <div>
            <dt className={statLabel}>{t('tracker.foot.distanceKm')}</dt>
            <dd className={statValue}>{formatKm(session.distanceM ?? 0, 2)}</dd>
          </div>
          <div>
            <dt className={statLabel}>{t('tracker.foot.pacePerKm')}</dt>
            <dd className={statValue}>{formatPace(session.distanceM, seconds) ?? '–'}</dd>
          </div>
          {typeof session.elevationGainM === 'number' && (
            <div>
              <dt className={statLabel}>{t('tracker.foot.climb')}</dt>
              <dd className={statValue}>{formatMetres(session.elevationGainM)}</dd>
            </div>
          )}
        </dl>
      )}

      {details && sportOnes.length > 0 && (
        <ul aria-label={t('publicTracker.newPr')} className="mt-3 flex flex-wrap gap-1.5">
          {sportOnes.map((record) => (
            <li key={record.kind} className={badge}>
              <StarIcon />
              {t(`tracker.foot.records.${record.kind}`)} {sportRecordValue(record.kind, record.value)}
            </li>
          ))}
        </ul>
      )}

      {details && session.type === 'bouldering' && <ProblemChips climbs={session.climbs} system={system} sends={session.sends} />}

      {activity && (
        <>
          <dl className="session-totals mt-4 flex flex-wrap gap-x-7 gap-y-2">
            {activityStats(t, session).map((stat) => (
              <div key={stat.label}>
                <dt className={statLabel}>{stat.label}</dt>
                <dd className={statValue}>{stat.value}</dd>
              </div>
            ))}
          </dl>
          {activityLine(t, session) && <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">{activityLine(t, session)}</p>}
        </>
      )}

      {!details && (gym || session.type === 'bouldering') && (
        <dl className="session-totals mt-4 flex flex-wrap gap-x-7 gap-y-2">
          {gym ? (
            <>
              <div>
                <dt className={statLabel}>{t('publicTracker.exercises')}</dt>
                <dd className={statValue}>{session.exerciseCount}</dd>
              </div>
              <div>
                <dt className={statLabel}>{t('tracker.log.statSets')}</dt>
                <dd className={statValue}>{session.setsDone}</dd>
              </div>
              <div>
                <dt className={statLabel}>{t('tracker.log.statLifted')}</dt>
                <dd className={statValue}>{formatVolume(session.volumeKg)}</dd>
              </div>
            </>
          ) : (
            <>
              <div>
                <dt className={statLabel}>{t('tracker.bouldering.sends')}</dt>
                <dd className={statValue}>{session.sends}</dd>
              </div>
              <div>
                <dt className={statLabel}>{t('tracker.bouldering.hardest')}</dt>
                <dd className={statValue}>{session.hardestSend ? gradeLabel(t, system, session.hardestSend) : '–'}</dd>
              </div>
              <div>
                <dt className={statLabel}>{t('tracker.bouldering.flashes')}</dt>
                <dd className={statValue}>{session.flashes}</dd>
              </div>
            </>
          )}
        </dl>
      )}

      {(expandable || footer) && (
        <div className="session-foot mt-3 flex items-center justify-between gap-3">
          {expandable && (
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={detailsButton}>
              {t(open ? 'publicTracker.hideDetails' : 'publicTracker.showDetails')}
              <ChevronIcon open={open} />
            </button>
          )}
          {/* Kudos stays on the right when there's no button */}
          {footer && <div className="session-footer ml-auto">{footer}</div>}
        </div>
      )}
    </article>
  )
}
