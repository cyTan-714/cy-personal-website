import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useDismiss } from '../../hooks/useDismiss'
import { useIsDark } from '../../hooks/useIsDark'
import { placeOf } from '../../lib/island/kinds'
import { PLACE_ON_MAP, pictureUrl } from '../../lib/island/map'
import type { PendingSession } from '../../lib/pendingSession'
import { streakRule, weeklySessions } from '../../lib/streak'
import {
  dayLabel,
  formatMinutes,
  formatWeight,
  goalProgress,
  minutesBetween,
  sessionKind,
  sessionNumber,
  sessionTitle,
  type Dashboard,
  type SessionListItem,
  type WeightOverview,
  type WorkoutListItem,
} from '../../lib/tracker'
import { weekDays } from '../../lib/weekDays'
import TypeGlyph from '../tracker/TypeGlyph'
import IslandHello from './IslandHello'
import { Continue, UpNext } from './StartActions'

type Props = {
  dashboard: Dashboard
  weight: WeightOverview
  onLog: () => void // opens the start sheet
}

const STREAK_WEEKS = 7 // the stone has room for this many
const PLANKS = 3 // the signpost has three arrows

// The wooden signs of Pip's island (Part 136): this week, your streak, your body weight and your latest sessions.
// They stand under it on phones and tablets, and on both sides of it on computers (IslandDesk), with two more for the
// greeting and what's up next (Part 139). Each sign is a painted picture with an empty board, and the words are
// ordinary text laid over the board, sized to the sign (sign-* in index.css), so they work in both languages and for
// a screen reader.
export default function IslandSigns({ dashboard, weight, onLog }: Props) {
  return (
    <div className="signs">
      <WeekSign dashboard={dashboard} />
      <StreakSign dashboard={dashboard} />
      <WeightSign weight={weight} />
      <RecentSign sessions={dashboard.recentSessions} onLog={onLog} />
    </div>
  )
}

// One sign: its picture by day or by night. When the theme changes, the old picture stays until the other has
// downloaded.
function Sign({ name, width, height, children }: { name: 'hi' | 'next' | 'week' | 'streak' | 'weight' | 'recent'; width: number; height: number; children: ReactNode }) {
  const dark = useIsDark()
  return (
    <section aria-labelledby={`sign-${name}`} className={`sign sign-${name}`}>
      <img src={pictureUrl(`sign-${name}`, dark)} width={width} height={height} alt="" draggable={false} />
      {children}
    </section>
  )
}

// Computers only: phones and tablets have the greeting and what's up next on their own boards
export function HelloSign({ name }: { name: string }) {
  return (
    <Sign name="hi" width={864} height={560}>
      <IslandHello name={name} sign />
    </Sign>
  )
}

export function NextSign({ pending, upNext, onLog }: { pending: PendingSession | null; upNext: WorkoutListItem | null; onLog: () => void }) {
  return (
    <Sign name="next" width={862} height={918}>
      <div className="sign-face">{pending ? <Continue sign session={pending} /> : <UpNext sign workout={upNext} onLog={onLog} />}</div>
    </Sign>
  )
}

export function WeekSign({ dashboard }: { dashboard: Dashboard }) {
  const { t } = useTranslation()
  const { thisWeek } = dashboard
  return (
    <Sign name="week" width={904} height={672}>
      <div className="sign-face">
        <div className="sign-row">
          <h2 id="sign-week" className="sign-title">
            {t('tracker.dashboard.thisWeek')}
          </h2>
          <p className="sign-number">
            <span aria-hidden="true">{t('tracker.island.signs.ofTarget', { done: thisWeek.sessions, target: thisWeek.target })}</span>
            <span className="sr-only">{t('tracker.dashboard.ringLabel', { done: thisWeek.sessions, target: thisWeek.target })}</span>
          </p>
        </div>
        <ol className="sign-days">
          {weekDays(t, thisWeek, dashboard.today).map(({ day, label, isToday, trained }) => (
            <li key={day} data-today={isToday ? '' : undefined}>
              <i aria-hidden="true" data-on={trained ? '' : undefined}>
                {trained && (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                )}
              </i>
              <span aria-hidden="true">{day}</span>
              <span className="sr-only">{label}</span>
            </li>
          ))}
        </ol>
      </div>
    </Sign>
  )
}

// The stone: tap it for how a streak counts
export function StreakSign({ dashboard }: { dashboard: Dashboard }) {
  const { t } = useTranslation()
  const { streak, thisWeek, activity } = dashboard
  const [explaining, setExplaining] = useState(false)
  const box = useDismiss<HTMLDivElement>(explaining, () => setExplaining(false))
  const weeks = weeklySessions(activity.days, thisWeek.from, STREAK_WEEKS)

  return (
    <Sign name="streak" width={886} height={900}>
      <div ref={box} className="contents">
        <div className="sign-face">
          <h2 id="sign-streak" className="sign-title">
            <Flame lit={streak.weeks > 0} />
            {t('tracker.dashboard.streak')}
          </h2>
          <p className="sign-number">
            {streak.weeks} {t('tracker.dashboard.weekWord', { count: streak.weeks })}
          </p>
          {/* one per week, this week last: lit when it reached your target */}
          <div aria-hidden="true" className="sign-weeks">
            {weeks.map((count, index) => (
              <i key={index} data-on={count >= thisWeek.target ? '' : undefined} />
            ))}
          </div>
        </div>
        <button
          type="button"
          aria-label={t('tracker.dashboard.streakInfo')}
          aria-expanded={explaining}
          aria-controls={explaining ? 'streak-rule' : undefined}
          onClick={() => setExplaining(!explaining)}
          className="sign-tap"
        />
        {explaining && (
          <p id="streak-rule" className="sign-note">
            {streakRule(t, streak, thisWeek.target)}
          </p>
        )}
      </div>
    </Sign>
  )
}

function Flame({ lit }: { lit: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 28" className={lit ? undefined : 'opacity-45 grayscale'}>
      <path
        fill="#ff7d1a"
        d="M12.6 1c1 4.5 8.6 8 8.6 16A9.2 9.7 0 0 1 2.8 17.4C2.8 13.4 4.8 10.8 6.5 8.6c.3 2 .9 3.3 2.2 4.2C8.5 8.2 10 4 12.6 1z"
      />
      <path fill="#ffd04a" d="M12.3 13.5c.6 2.7 4.3 4 4.3 8a4.6 4.9 0 0 1-9.2.2c0-2 1-3.3 1.9-4.3.3 1 .7 1.5 1.3 1.8-.1-2.1.5-4.2 1.7-5.7z" />
    </svg>
  )
}

// The scale: your latest weigh-in, with a small bar for the way to your goal. It opens the body-weight page.
export function WeightSign({ weight }: { weight: WeightOverview }) {
  const { t } = useTranslation()
  const { latest, goal } = weight
  const progress = latest && goal && goal.direction !== 'keep' ? goalProgress(goal, latest.weightKg) : null
  const percent = progress ? Math.round(progress.share * 100) : 0

  return (
    <Sign name="weight" width={918} height={658}>
      <div className="sign-face">
        <h2 id="sign-weight" className="sign-title">
          {t('tracker.dashboard.bodyWeight')}
        </h2>
        {latest ? (
          <p className="sign-number">{t('tracker.weight.pointValue', { weight: formatWeight(latest.weightKg) })}</p>
        ) : (
          <p className="sign-line">{t('tracker.dashboard.logWeight')}</p>
        )}
        {goal && progress && (
          <div
            role="img"
            aria-label={t('tracker.dashboard.goalProgress', { percent, start: formatWeight(goal.startKg), target: formatWeight(goal.targetKg) })}
            className="sign-bar"
          >
            <i style={{ width: `${percent}%` }} />
          </div>
        )}
      </div>
      <Link to="/dashboard/weight" aria-label={latest ? t('tracker.dashboard.openWeight') : t('tracker.dashboard.logWeight')} className="sign-tap" />
    </Sign>
  )
}

// The signpost: your three latest sessions, each an arrow to its page. Its title opens History.
export function RecentSign({ sessions, onLog }: { sessions: SessionListItem[]; onLog: () => void }) {
  const { t } = useTranslation()
  return (
    <Sign name="recent" width={866} height={720}>
      <h2>
        <Link to="/dashboard/sessions">
          <span id="sign-recent">{t('tracker.dashboard.recent')}</span>
          <span className="sr-only">{t('tracker.dashboard.seeAll')}</span>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </Link>
      </h2>
      <ul className="sign-planks">
        {sessions.slice(0, PLANKS).map((session) => (
          <li key={session.id}>
            <Link to={`/dashboard/sessions/${session.id}`}>
              <Badge type={sessionKind(session)} sport={session.sport} ownActivity={session.ownActivity} />
              <span>
                <b>{sessionTitle(session)}</b>
                <small>{plankLine(session, t('tracker.log.recordShort'))}</small>
              </span>
            </Link>
          </li>
        ))}
        {/* Before your first session: log one, or see what a shared tracker looks like */}
        {sessions.length === 0 && (
          <>
            <li>
              <button type="button" onClick={onLog} aria-haspopup="dialog">
                <Badge type="gym" />
                <span>
                  <b>{t('tracker.island.signs.nothingYet')}</b>
                  <small>{t('tracker.island.signs.logFirst')}</small>
                </span>
              </button>
            </li>
            <li>
              <Link to="/tracker">
                <Badge type="hike" />
                <span>
                  <b>{t('tracker.island.signs.example')}</b>
                  <small>{t('tracker.island.signs.exampleLine')}</small>
                </span>
              </Link>
            </li>
          </>
        )}
      </ul>
    </Sign>
  )
}

// The kind's picture, in the colour of its place on the island
function Badge({ type, sport, ownActivity }: Pick<SessionListItem, 'type' | 'sport' | 'ownActivity'>) {
  return (
    <i aria-hidden="true" style={{ background: PLACE_ON_MAP[placeOf(type, sport)].colour }}>
      <TypeGlyph type={type} sport={sport} ownActivity={ownActivity} size={18} />
    </i>
  )
}

// "Today · 4.7 t · PR": the day, then the session's number, or how long it took when it has none
function plankLine(session: SessionListItem, record: string) {
  const parts = [dayLabel(session.startedAt)]
  const number = sessionNumber(session)
  if (number) parts.push(number)
  else if (session.endedAt) parts.push(formatMinutes(minutesBetween(session.startedAt, session.endedAt)))
  if ((session.recordCount ?? 0) > 0) parts.push(record)
  return parts.join(' · ')
}
