import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate } from 'react-router'
import GlowStone from '../components/finish/GlowStone'
import SessionSign, { type SignStat } from '../components/finish/SessionSign'
import WhoSees from '../components/finish/WhoSees'
import Scene from '../components/scene/Scene'
import SavedView from '../components/tracker/SavedView'
import { usePageMeta } from '../hooks/usePageMeta'
import { addOwnActivity } from '../lib/activities'
import { activityLine, activityStats, type ActivityFacts } from '../lib/activityStats'
import { ApiError, isOffline, isWakingUp } from '../lib/api'
import { readActivity } from '../lib/pendingActivity'
import {
  boulderTotals,
  clearPending,
  findProblems,
  loadPending,
  readFoot,
  savePending,
  sessionPath,
  sessionTotals,
  toSaveRequest,
  type PendingSession,
} from '../lib/pendingSession'
import {
  formatClock,
  formatDay,
  formatKm,
  formatMetres,
  formatMinutes,
  formatPace,
  formatTime,
  formatVolume,
  getDashboard,
  getSettings,
  gradeLabel,
  minutesBetween,
  placeName,
  saveSession,
  secondsBetween,
  type Dashboard,
  type SavedSession,
  type Visibility,
} from '../lib/tracker'

// What went wrong sits under the form ("not saved yet: you're offline"), often below the screen's edge on a
// phone, so it scrolls into sight when it appears. Outside the component, so it's the same function on
// every render and React only calls it when the box appears (a callback ref).
function scrollIntoSight(node: HTMLElement | null) {
  node?.scrollIntoView({ block: 'center', behavior: 'smooth' })
}

// review: checking it over · saving: the first try · waking: trying again while the server
// wakes up · stuck: it didn't wake up in time · saved: done
type Phase = 'review' | 'saving' | 'waking' | 'stuck' | 'saved'

// While the server wakes up, the save is tried every 5 seconds, for about two minutes
const RETRY_MS = 5000
const MAX_TRIES = 24

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// A new activity of your own joins your list first, as the session points at it. If it's in there already
// (the API answers 409 with its id), such as after a try whose answer got lost, that one is used.
async function withOwnActivity(session: PendingSession): Promise<PendingSession> {
  const { activity } = session
  if (!activity || activity.sport !== 'other' || activity.own) return session
  const wanted = { name: activity.newName.trim(), icon: activity.newIcon }
  try {
    return { ...session, activity: { ...activity, own: await addOwnActivity(wanted) } }
  } catch (err) {
    const id = err instanceof ApiError && err.status === 409 ? err.problem?.activityId : undefined
    if (typeof id !== 'number') throw err
    return { ...session, activity: { ...activity, own: { ...wanted, id } } }
  }
}

// The wrap-up screen, for every kind, at a glowing stone in the forest (Part 183): the session on a sign with its totals,
// who can see it, a note, then Save session. Saving keeps trying while the free server wakes up (the stone pulses), and the
// session stays on this device until it's saved. Then the saved screen (SavedView) takes over, and the stone shines.
export default function LogFinish() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  usePageMeta({ title: t('tracker.log.finishTitle') })
  const [session, setSession] = useState(() => loadPending())
  const [now] = useState(() => Date.now())
  const [phase, setPhase] = useState<Phase>('review')
  const [tries, setTries] = useState(0)
  const [error, setError] = useState<string | null>(null)
  // The last Save failed because the device is offline: the session waits here, and saves by itself
  // when the connection is back (the effect below)
  const [offline, setOffline] = useState(false)
  const [saved, setSaved] = useState<SavedSession | null>(null)
  const [dashboard, setDashboard] = useState<Dashboard | null>(null) // your week and island after saving, once it answers
  const [defaultVisibility, setDefaultVisibility] = useState<Visibility | null>(null) // for the "Your default" badge
  // Whether this page is still open, so the retries stop when you leave it
  const open = useRef(false)

  useEffect(() => {
    open.current = true
    return () => {
      open.current = false
    }
  }, [])

  // Back online after a Save that failed offline: try again, with the session as it is now
  const saveWhenOnline = useEffectEvent(() => {
    const current = loadPending()
    if (current && open.current) void save(current)
  })
  useEffect(() => {
    if (!offline) return
    window.addEventListener('online', saveWhenOnline)
    return () => window.removeEventListener('online', saveWhenOnline)
  }, [offline])

  // Your default from the settings, to mark it among the choices. Without it they just have no badge.
  useEffect(() => {
    let cancelled = false
    getSettings()
      .then((settings) => {
        if (!cancelled) setDefaultVisibility(settings.defaultVisibility)
      })
      .catch(() => {
        // Only the badge depends on it
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (saved) {
    const place = session?.type === 'bouldering' ? session.place : null
    // A place you haven't rated yet: right after a session there is a good time to
    return <SavedView saved={saved} ratePlace={place && place.myStars === null ? place : null} dashboard={dashboard} />
  }

  // Nothing to wrap up here: back to where the session (if any) carries on
  if (!session) {
    return <Navigate to="/dashboard/log" replace />
  }
  if ((session.mode === 'live' && !session.reviewing) || session.startedAt === null) {
    return <Navigate to={sessionPath(session)} replace />
  }
  const startedAt = session.startedAt
  const bouldering = session.type === 'bouldering'
  const system = session.gradeSystem ?? 'bumpDots'
  const totals = sessionTotals(session)
  const boulder = boulderTotals(session)
  const foot = session.foot ? readFoot(session.foot, now) : null
  const onFoot = foot?.ok ? foot.value : null
  const activity = session.activity ? readActivity(session.activity, now) : null
  const facts: ActivityFacts | null =
    session.activity && activity?.ok ? { ...activity.value, sport: session.activity.sport, effort: session.activity.effort } : null
  // What still needs fixing before it can be saved
  const issues = findProblems(session, now)
  const busy = phase === 'saving' || phase === 'waking'

  function update(next: PendingSession) {
    setSession(next)
    savePending(next)
  }

  function backToSession(current: PendingSession) {
    if (busy) return // the session is on its way to the server
    // Back to logging: for a live session the clock carries on, so the end time goes
    savePending({ ...current, reviewing: false, endedAt: current.mode === 'live' ? null : current.endedAt })
    navigate(sessionPath(current))
  }

  // Sends the session, and while the server is waking up, sends it again every few seconds.
  // Sending it twice is safe: the clientId tells the API it's the same session.
  async function save(current: PendingSession) {
    setError(null)
    setOffline(false)
    setPhase('saving')
    let ready = current
    for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
      try {
        if (ready.activity) {
          // Kept once it's done, so another try doesn't add the activity again
          ready = await withOwnActivity(ready)
          update(ready)
        }
        const result = await saveSession(toSaveRequest(ready))
        clearPending() // saved on the server, so this device can let it go
        setSaved(result)
        setPhase('saved')
        window.scrollTo(0, 0)
        // Your week with this session counted, and what it opened on the island. If the server is slow
        // or the call fails, the saved screen goes without them.
        getDashboard()
          .then((answer) => {
            if (open.current) setDashboard(answer)
          })
          .catch(() => {})
        return
      } catch (err) {
        if (isOffline(err)) {
          setOffline(true)
          setPhase('review')
          return
        }
        if (!isWakingUp(err)) {
          setError(
            err instanceof ApiError && err.status === 401
              ? t('tracker.log.signedOut')
              : err instanceof Error
                ? err.message
                : String(err),
          )
          setPhase('review')
          return
        }
        if (!open.current) return // you left the page: the session waits on this device
        setTries(attempt)
        setPhase('waking')
        await wait(RETRY_MS)
        if (!open.current) return
      }
    }
    setPhase('stuck')
  }

  // What each choice shows others. Public shows different things for each kind.
  function hintFor(option: Visibility) {
    if (option === 'public' && session?.foot) return t('tracker.foot.publicHint')
    if (option === 'public' && session?.activity) return t('tracker.activity.publicHint')
    return t(`tracker.visibilityHint.${option}`)
  }

  // "Sun, Dec 6 · 7:12 PM to 8:06 PM · 54 min", or "… · 7:12 PM · length not recorded"
  const day = formatDay(startedAt)
  const when = session.endedAt
    ? t('tracker.log.finishWhen', {
        day,
        from: formatTime(startedAt),
        to: formatTime(session.endedAt),
        length: formatMinutes(minutesBetween(startedAt, session.endedAt)),
      })
    : t('tracker.log.finishWhenOpen', { day, from: formatTime(startedAt) })

  // The three numbers on the sign
  const stats: SignStat[] = facts
    ? activityStats(t, facts)
    : session.activity
      ? []
      : session.foot
        ? [
            { label: t('tracker.foot.distanceKm'), value: onFoot ? formatKm(onFoot.distanceM, 2) : '–' },
            { label: t('tracker.foot.time'), value: onFoot ? formatClock(secondsBetween(onFoot.startedAt, onFoot.endedAt)) : '–' },
            // A run's pace, and a hike's climb, which matters more there
            session.type === 'hike'
              ? { label: t('tracker.foot.climb'), value: onFoot && onFoot.elevationGainM !== null ? formatMetres(onFoot.elevationGainM) : '–' }
              : { label: t('tracker.foot.pacePerKm'), value: (onFoot && formatPace(onFoot.distanceM, secondsBetween(onFoot.startedAt, onFoot.endedAt))) ?? '–' },
          ]
        : bouldering
          ? [
              { label: t('tracker.bouldering.sends'), value: boulder.sends },
              { label: t('tracker.bouldering.hardest'), value: boulder.hardest ? gradeLabel(t, system, boulder.hardest) : '–' },
              { label: t('tracker.bouldering.flashes'), value: boulder.flashes, gold: boulder.flashes > 0 },
            ]
          : [
              { label: t('tracker.log.statSets'), value: totals.sets },
              { label: t('tracker.log.statLifted'), value: formatVolume(totals.volumeKg) },
              { label: t('tracker.log.statRecords'), value: totals.records, gold: totals.records > 0 },
            ]
  const away = phase === 'waking' || phase === 'stuck' // the form makes way for how the saving goes

  return (
    <Scene
      look="glowstone"
      title={t('tracker.log.finishTitle')}
      back={
        away
          ? null
          : {
              to: sessionPath(session),
              label: t('tracker.log.backToSession'),
              long: t('tracker.log.backToSession'),
              onClick: (event) => {
                event.preventDefault()
                backToSession(session)
              },
            }
      }
    >
      <GlowStone mood={busy ? 'waiting' : 'ready'} />
      <div className="glowstone-board">
        <SessionSign
          title={session.title}
          when={bouldering && session.place ? `${placeName(session.place)} · ${when}` : when}
          stats={stats}
          line={facts ? activityLine(t, facts) : undefined}
        />

        {away ? (
          <div className="cream glowstone-body">
            <section role="status" className="glowstone-sheet">
              <div className="glowstone-panel glowstone-wait">
                <h2>{phase === 'waking' ? t('tracker.log.wakingTitle') : t('tracker.log.stuckTitle')}</h2>
                <p>{phase === 'waking' ? t('tracker.log.wakingText') : t('tracker.log.stuckText')}</p>
                <p>
                  <b>{t('tracker.log.safeOnDevice')}</b>
                </p>
                {phase === 'waking' && <p className="glowstone-try">{t('tracker.log.tryingAgain', { attempt: tries })}</p>}
              </div>
            </section>
            <div className="glowstone-end">
              {phase === 'stuck' && (
                <button type="button" onClick={() => save(session)} className="foot-review">
                  {t('tracker.log.tryAgain')}
                </button>
              )}
              <Link to="/dashboard" className="glowstone-other">
                {t('tracker.log.leaveForNow')}
              </Link>
            </div>
          </div>
        ) : (
          <div className="cream glowstone-body">
            <div className="glowstone-sheet">
              <WhoSees
                value={session.visibility}
                usual={defaultVisibility}
                hint={hintFor(session.visibility)}
                disabled={busy}
                onChange={(visibility) => update({ ...session, visibility })}
              />
              <div className="glowstone-panel glowstone-note">
                <label htmlFor="session-note">
                  {t('tracker.log.sessionNote')} <small>{t('tracker.log.optional')}</small>
                </label>
                <textarea
                  id="session-note"
                  rows={2}
                  maxLength={1000}
                  disabled={busy}
                  value={session.note}
                  onChange={(event) => update({ ...session, note: event.target.value })}
                  placeholder={t('tracker.log.sessionNotePlaceholder')}
                />
              </div>

              {issues.length > 0 && (
                <div className="foot-note">
                  <b>{t('tracker.log.problems.title')}</b>
                  <ul>
                    {issues.map((issue) => (
                      <li key={issue}>{issue}</li>
                    ))}
                  </ul>
                </div>
              )}
              {error && (
                <p ref={scrollIntoSight} role="alert" className="foot-note" data-tone="bad">
                  {error}
                </p>
              )}
              {offline && (
                <div ref={scrollIntoSight} role="alert" className="foot-note">
                  <b>{t('tracker.log.offlineTitle')}</b>
                  <p>{t('tracker.log.offlineText')}</p>
                </div>
              )}
            </div>
            <button type="button" disabled={issues.length > 0 || busy} onClick={() => save(session)} className="foot-review glowstone-save">
              {phase === 'saving' ? t('tracker.log.saving') : t('tracker.log.save')}
            </button>
            <p aria-live="polite" className="glowstone-small">
              {phase === 'saving' ? t('auth.wakeNote') : t('tracker.log.keptUntilSaved')}
            </p>
          </div>
        )}
      </div>
    </Scene>
  )
}
