import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useIsDark } from '../../hooks/useIsDark'
import { feedAuthor, type FeedItem } from '../../lib/feed'
import { pictureUrl } from '../../lib/island/map'
import { recordKey, recordName, recordValue, shortGain } from '../../lib/records'
import {
  allRecords,
  formatDate,
  gradeLabel,
  localDay,
  sessionNumber,
  sessionTitle,
  type Dashboard,
  type GradePyramid,
  type PersonalRecord,
} from '../../lib/tracker'
import { weekLine } from '../../lib/weekLine'
import MemberAvatar from '../publicTracker/MemberAvatar'
import GardenPip from './GardenPip'
import YearInBloom from './YearInBloom'

type Props = {
  dashboard: Dashboard
  community: FeedItem[] | null // null when it couldn't load
}

const RECORDS = 5 // the panel has room for this many; index.css hides the last one below 1360px
const MOST_HOLDS = 24 // more sends than this at one grade are drawn as a bar
const ROOMY = 8 // with more grades than this, the pyramid needs the hardest send's line too

// "Dec 27": the boards are narrow
const shortDay = (startedAt: string) => formatDate(localDay(new Date(startedAt)), { month: 'short', day: 'numeric' })

// Pip's garden stall (Part 141): the bottom of Home on computers, under the island. One painted wooden stall with your
// week on its sign, your year in flowers on the wide board, and your grade pyramid, records and the Community on the
// three boards below. The painting is empty, and the words are ordinary text laid over its boards, sized to the stall
// (stall-* in index.css). Phones and tablets have the same numbers in tiles (DashboardTiles, CommunityTile).
export default function GardenStall({ dashboard, community }: Props) {
  const { t } = useTranslation()
  const dark = useIsDark()
  const ref = useRef<HTMLElement>(null)
  const [visible, setVisible] = useState(false)
  const [seen, setSeen] = useState(false)

  // The flowers grow the first time you scroll here, and Pip is only drawn while you can see the stall
  useEffect(() => {
    if (!ref.current) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting)
        if (entry.isIntersecting) setSeen(true)
      },
      { threshold: 0.2 },
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  return (
    <section ref={ref} aria-label={t('tracker.island.garden.label')} data-seen={seen ? '' : undefined} className="stall sign-wood">
      <img src={pictureUrl('stall', dark)} width={2480} height={1742} alt="" loading="lazy" decoding="async" draggable={false} />
      <div className="stall-panel stall-week">
        <p>{t('tracker.dashboard.weekEyebrow', { week: dashboard.thisWeek.week, weekday: formatDate(dashboard.today, { weekday: 'long' }) })}</p>
        <p>{weekLine(t, dashboard, 'home')}</p>
      </div>
      <YearInBloom activity={dashboard.activity} today={dashboard.today} />
      <Pyramid pyramid={dashboard.pyramid} />
      <Records records={allRecords(dashboard)} />
      <Community items={community} />
      <GardenPip visible={visible} />
    </section>
  )
}

// Climbing-hold colours, one per grade
const HOLDS = ['#e0527d', '#f8742f', '#e39a0a', '#46a457', '#3089d0', '#8c6bdc']

// Sends per grade over the last 90 days, hardest at the top: one hold for each boulder you sent
function Pyramid({ pyramid }: { pyramid: GradePyramid | null }) {
  const { t } = useTranslation()
  const label = (grade: string) => (pyramid ? gradeLabel(t, pyramid.system, grade) : grade)
  const busiest = Math.max(1, ...(pyramid?.grades.map((row) => row.sends) ?? []))

  return (
    <section aria-labelledby="garden-pyramid" className="stall-panel stall-pyramid">
      <div className="stall-head">
        <h2 id="garden-pyramid">{t('tracker.dashboard.pyramid')}</h2>
        {pyramid && <p>{t('tracker.island.garden.days', { count: pyramid.days })}</p>}
      </div>
      {!pyramid && <p className="stall-empty">{t('tracker.dashboard.noPyramid')}</p>}
      {pyramid && (
        <>
          <div
            role="img"
            aria-label={t('tracker.dashboard.pyramidLabel', {
              days: pyramid.days,
              counts: pyramid.grades.map((row) => `${label(row.grade)} ${row.sends}`).join(', '),
            })}
            data-many={pyramid.grades.length > ROOMY ? '' : undefined}
            className="stall-grades"
            style={{ '--most': Math.max(busiest, 8) } as CSSProperties}
          >
            {pyramid.grades.map((row, index) => (
              <div key={row.grade} aria-hidden="true" style={{ '--hold': HOLDS[(pyramid.grades.length - 1 - index) % HOLDS.length] } as CSSProperties}>
                <b>{label(row.grade)}</b>
                <span>
                  {busiest > MOST_HOLDS
                    ? row.sends > 0 && <i data-bar="" style={{ width: `${(row.sends / busiest) * 100}%` }} />
                    : Array.from({ length: row.sends }, (_, send) => <i key={send} />)}
                </span>
                <b>{row.sends}</b>
              </div>
            ))}
          </div>
          {pyramid.grades.length <= ROOMY && (
            <p className="stall-foot">
              <span>
                {t('tracker.dashboard.hardestSend')} <b>{label(pyramid.hardestSend.grade)}</b>
                {pyramid.hardestSend.approxV && ` ${t('tracker.dashboard.approx', { grade: pyramid.hardestSend.approxV })}`}
              </span>
              {pyramid.hardestFlash && (
                <span>
                  {t('tracker.dashboard.flashedUpTo')} <b>{label(pyramid.hardestFlash)}</b>
                </span>
              )}
            </p>
          )}
        </>
      )}
    </section>
  )
}

// Your latest personal records, each with a trophy and a link to the session that set it
function Records({ records }: { records: PersonalRecord[] }) {
  const { t } = useTranslation()
  return (
    <section aria-labelledby="garden-records" className="stall-panel stall-records">
      <div className="stall-head">
        <h2 id="garden-records">{t('tracker.dashboard.records')}</h2>
      </div>
      {records.length === 0 ? (
        <p className="stall-empty">{t('tracker.dashboard.noRecords')}</p>
      ) : (
        <ul>
          {records.slice(0, RECORDS).map((record) => (
            <li key={recordKey(record)}>
              <Link to={`/dashboard/sessions/${record.sessionId}`}>
                <Trophy />
                <span>
                  <b>{recordName(t, record)}</b>
                  <small>
                    {shortDay(record.startedAt)} · {shortGain(t, record)}
                  </small>
                </span>
                <strong>{recordValue(t, record)}</strong>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Trophy() {
  return (
    <svg aria-hidden="true" viewBox="-24 -20 48 52">
      <path d="M-14-13c-13 0-11 17 3 17M14-13c13 0 11 17-3 17" stroke="#e39a17" strokeWidth="4" fill="none" />
      <path d="M-15-17h30c0 20-5 30-15 31c-10-1-15-11-15-31z" fill="#ffc02e" />
      <path d="M-10-13c0 12 2 18 5 22" stroke="#fff3bd" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M-3.5 13h7v9h-7z" fill="#d98a10" />
      <rect x="-13" y="21" width="26" height="9" rx="3" fill="#7b4218" />
    </svg>
  )
}

// The newest sessions members shared, as postcards, and See all for the feed
function Community({ items }: { items: FeedItem[] | null }) {
  const { t } = useTranslation()
  return (
    <section aria-labelledby="garden-community" className="stall-panel stall-community">
      <div className="stall-head">
        <h2 id="garden-community">{t('community.title')}</h2>
        <Link to="/dashboard/feed">{t('community.seeAll')}</Link>
      </div>
      {!items?.length && <p className="stall-empty">{items ? t('community.homeEmpty') : t('tracker.island.garden.noCommunity')}</p>}
      {items && items.length > 0 && (
        <ul>
          {items.map((item) => (
            <Postcard key={item.session.id} item={item} />
          ))}
        </ul>
      )}
    </section>
  )
}

function Postcard({ item }: { item: FeedItem }) {
  const { t } = useTranslation()
  const { session, author } = item
  const { name, page } = feedAuthor(t, item)
  const kudos = session.kudosCount ?? 0
  return (
    <li>
      <MemberAvatar name={author.name} avatar={author.avatar} />
      <span>
        <b>{page ? <Link to={page}>{name}</Link> : name}</b>
        <small>
          {shortDay(session.startedAt)} · {sessionTitle(session)}
        </small>
      </span>
      <span>
        <strong>{sessionNumber(session)}</strong>
        {kudos > 0 && <small>{t('community.kudosCount', { count: kudos })}</small>}
      </span>
    </li>
  )
}
