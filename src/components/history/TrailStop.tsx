import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { useIsDark } from '../../hooks/useIsDark'
import { pictureUrl } from '../../lib/island/map'
import { stopPicture } from '../../lib/island/stops'
import { cutAtWords, matchLine } from '../../lib/sessionSearch'
import { formatDate, localDay, sessionMeta, sessionNumber, sessionTitle, type SessionListItem } from '../../lib/tracker'
import RouteOutline from '../tracker/RouteOutline'
import { recordBadge } from '../tracker/trackerStyles'
import TrailPath, { TRAIL_X } from './TrailPath'

type Props = {
  session: SessionListItem
  index: number // the stops take turns, a little left and a little right of the path's middle
  boardLink?: string // on computers, the address that opens it on the board beside the trail; it goes to its page otherwise
  open?: boolean // it's on the board now
  words: string[] // what you searched for, marked where it was found; empty for the plain list
}

// One session on the trail, linking to its page or the board: a round picture of the place on the island you trained at, over
// the edge of a card with its title, the day, how long or where, who can see it, and its number. In a search the
// card says why it was found instead of how long or where.
export default function TrailStop({ session, index, boardLink, open = false, words }: Props) {
  const { t } = useTranslation()
  const { search } = useLocation()
  const night = useIsDark()
  const records = session.recordCount ?? 0
  const route = session.routeOutline && session.routeOutline.length > 0 ? session.routeOutline : null
  const bend = TRAIL_X + (index % 2 ? 4 : -4)

  // The day first and who can see it last; what's between them may wrap
  const parts = sessionMeta(session)
  if (words.length > 0) {
    // No month sign says which year it was
    const day = localDay(new Date(session.startedAt))
    if (Number(day.slice(0, 4)) !== new Date().getFullYear()) parts[0] = formatDate(day, { day: 'numeric', month: 'short', year: 'numeric' })
    if (session.match) parts.splice(1, parts.length - 2)
  }

  return (
    <li className="trail-row">
      <TrailPath bend={bend} />
      <Link
        to={boardLink ?? `/dashboard/sessions/${session.id}`}
        // The board changes without a step for Back; a session's page brings you back to this search
        replace={boardLink !== undefined}
        state={{ history: search }}
        aria-current={open || undefined}
        className="trail-card"
      >
        <span className="trail-picture" style={{ left: bend }}>
          <img src={pictureUrl(stopPicture(session), night)} alt="" loading="lazy" draggable={false} />
        </span>
        <span className="min-w-0 flex-1">
          <b>
            <Marked text={sessionTitle(session)} words={words} />
          </b>
          <small>
            {parts.map((part, i) => (
              <span key={i}>
                {i > 0 && ' · '}
                <span className={i === 0 || i === parts.length - 1 ? 'whitespace-nowrap' : undefined}>{part}</span>
              </span>
            ))}
          </small>
          {session.match && (
            <span className="mt-0.5 line-clamp-2 text-[13px] leading-snug font-medium">
              <Marked text={matchLine(session.match)} words={words} />
            </span>
          )}
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1">
          {(records > 0 || route) && (
            <span className="flex items-center gap-1.5">
              {/* Only a picture: the card's text already says what it is, so screen readers skip it */}
              {route && (
                <RouteOutline pieces={route} type={session.type === 'hike' ? 'hike' : 'run'} width={40} height={26} strokeWidth={2.5} className="h-6.5 w-10" />
              )}
              {/* Just "PR" to the eye, however many; screen readers hear how many */}
              {records > 0 && (
                <span className={`${recordBadge} h-5!`}>
                  <span aria-hidden="true">{t('tracker.log.recordShort')}</span>
                  <span className="sr-only">{t('tracker.sessions.records', { count: records })}</span>
                </span>
              )}
            </span>
          )}
          <strong>{sessionNumber(session)}</strong>
        </span>
      </Link>
    </li>
  )
}

function Marked({ text, words }: { text: string; words: string[] }) {
  return cutAtWords(text, words).map((piece, i) => (i % 2 ? <mark key={i}>{piece}</mark> : piece))
}
