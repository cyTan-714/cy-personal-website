import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate } from 'react-router'
import { accentButton, secondaryButton } from '../components/buttonStyles'
import { formError, textInput } from '../components/formStyles'
import { plainTile } from '../components/layoutStyles'
import LogFooter from '../components/tracker/LogFooter'
import LogHeader from '../components/tracker/LogHeader'
import SavedView from '../components/tracker/SavedView'
import { bigAccentButton } from '../components/tracker/trackerStyles'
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
  VISIBILITIES,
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
  type SavedSession,
  type Visibility,
} from '../lib/tracker'
import { weekLine } from '../lib/weekLine'

// The "not saved yet: you're offline" box sits under the form, often below the screen's edge on a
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

const statBox = 'rounded-xl bg-slate-100 px-2.5 py-2 dark:bg-slate-800'
const statLabel = 'text-xs font-medium text-slate-500 dark:text-slate-400'
const statValue = 'font-display text-[22px] leading-tight font-semibold text-slate-900 tabular-nums dark:text-white'
// The records box turns amber once there is one, like the PR badges
const recordBox = 'rounded-xl bg-amber-50 px-2.5 py-2 dark:bg-amber-400/10'
const recordLabel = 'text-xs font-medium text-amber-800 dark:text-amber-300'
const recordValue = 'font-display text-[22px] leading-tight font-semibold text-amber-800 tabular-nums dark:text-amber-300'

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

// The wrap-up screen, for every kind: the session in a card with its totals, who can see it, a note,
// then Save session. Saving keeps trying while the free server wakes up, and the session
// stays on this device until it's saved. Then the saved screen (SavedView) takes over.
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
  const [weekText, setWeekText] = useState<string | null>(null) // your week after saving, once the dashboard answers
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
    return <SavedView saved={saved} ratePlace={place && place.myStars === null ? place : null} weekText={weekText} />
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
        // Your week with this session counted. It's only one sentence, so if the server is slow
        // or the call fails, the saved screen goes without it.
        getDashboard()
          .then((dashboard) => {
            if (open.current) setWeekText(weekLine(t, dashboard, 'saved'))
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

  if (phase === 'waking' || phase === 'stuck') {
    return (
      <div className="space-y-6">
        <meta name="robots" content="noindex" />
        <section role="status" className={`${plainTile} max-w-2xl p-6`}>
          <p className="text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">{session.title}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {phase === 'waking' ? t('tracker.log.wakingTitle') : t('tracker.log.stuckTitle')}
          </h1>
          <p className="mt-3 leading-relaxed">
            {phase === 'waking' ? t('tracker.log.wakingText') : t('tracker.log.stuckText')}
          </p>
          <p className="mt-3 font-medium text-slate-900 dark:text-white">{t('tracker.log.safeOnDevice')}</p>
          {phase === 'waking' && (
            <p className="mt-4 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-amber-500" />
              {t('tracker.log.tryingAgain', { attempt: tries })}
            </p>
          )}
        </section>
        <div className="flex flex-wrap gap-3">
          {phase === 'stuck' && (
            <button type="button" onClick={() => save(session)} className={accentButton}>
              {t('tracker.log.tryAgain')}
            </button>
          )}
          <Link to="/dashboard" className={secondaryButton}>
            {t('tracker.log.leaveForNow')}
          </Link>
        </div>
      </div>
    )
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

  // On phones the bottom padding keeps the end of the page clear of Save session
  return (
    <div className="max-sm:pb-36">
      <meta name="robots" content="noindex" />
      <LogHeader onBack={() => backToSession(session)} backLabel={t('tracker.log.backToSession')} title={t('tracker.log.finishTitle')} />

      <div className="max-w-2xl">
        <section aria-labelledby="finish-summary" className={`${plainTile} mt-3 p-3.5 sm:mt-6`}>
          <h2 id="finish-summary" className="font-display text-[22px] leading-tight font-semibold text-slate-900 dark:text-white">
            {session.title}
          </h2>
          <p className="mt-0.5 text-[13px] text-slate-500 dark:text-slate-400">
            {bouldering && session.place ? `${placeName(session.place)} · ${when}` : when}
          </p>
          {facts ? (
            <>
              <dl className="mt-3 grid grid-cols-3 gap-2">
                {activityStats(t, facts).map((stat) => (
                  <div key={stat.label} className={statBox}>
                    <dt className={statLabel}>{stat.label}</dt>
                    <dd className={`${statValue} whitespace-nowrap max-sm:text-lg`}>{stat.value}</dd>
                  </div>
                ))}
              </dl>
              {activityLine(t, facts) && <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300">{activityLine(t, facts)}</p>}
            </>
          ) : session.activity ? null : session.foot ? (
            // A run: distance, time and pace. A hike: distance, time and climb, which matters more there.
            <dl className="mt-3 grid grid-cols-3 gap-2">
              <div className={statBox}>
                <dt className={statLabel}>{t('tracker.foot.distanceKm')}</dt>
                <dd className={statValue}>{onFoot ? formatKm(onFoot.distanceM, 2) : '–'}</dd>
              </div>
              <div className={statBox}>
                <dt className={statLabel}>{t('tracker.foot.time')}</dt>
                <dd className={statValue}>{onFoot ? formatClock(secondsBetween(onFoot.startedAt, onFoot.endedAt)) : '–'}</dd>
              </div>
              {session.type === 'hike' ? (
                <div className={statBox}>
                  <dt className={statLabel}>{t('tracker.foot.climb')}</dt>
                  <dd className={statValue}>{onFoot && onFoot.elevationGainM !== null ? formatMetres(onFoot.elevationGainM) : '–'}</dd>
                </div>
              ) : (
                <div className={statBox}>
                  <dt className={statLabel}>{t('tracker.foot.pacePerKm')}</dt>
                  <dd className={statValue}>{(onFoot && formatPace(onFoot.distanceM, secondsBetween(onFoot.startedAt, onFoot.endedAt))) ?? '–'}</dd>
                </div>
              )}
            </dl>
          ) : bouldering ? (
            <dl className="mt-3 grid grid-cols-3 gap-2">
              <div className={statBox}>
                <dt className={statLabel}>{t('tracker.bouldering.sends')}</dt>
                <dd className={statValue}>{boulder.sends}</dd>
              </div>
              <div className={statBox}>
                <dt className={statLabel}>{t('tracker.bouldering.hardest')}</dt>
                <dd className={statValue}>{boulder.hardest ? gradeLabel(t, system, boulder.hardest) : '–'}</dd>
              </div>
              <div className={boulder.flashes > 0 ? recordBox : statBox}>
                <dt className={boulder.flashes > 0 ? recordLabel : statLabel}>{t('tracker.bouldering.flashes')}</dt>
                <dd className={boulder.flashes > 0 ? recordValue : statValue}>{boulder.flashes}</dd>
              </div>
            </dl>
          ) : (
            <dl className="mt-3 grid grid-cols-3 gap-2">
              <div className={statBox}>
                <dt className={statLabel}>{t('tracker.log.statSets')}</dt>
                <dd className={statValue}>{totals.sets}</dd>
              </div>
              <div className={statBox}>
                <dt className={statLabel}>{t('tracker.log.statLifted')}</dt>
                <dd className={statValue}>{formatVolume(totals.volumeKg)}</dd>
              </div>
              <div className={totals.records > 0 ? recordBox : statBox}>
                <dt className={totals.records > 0 ? recordLabel : statLabel}>{t('tracker.log.statRecords')}</dt>
                <dd className={totals.records > 0 ? recordValue : statValue}>{totals.records}</dd>
              </div>
            </dl>
          )}
        </section>

        <fieldset disabled={busy} className={`${plainTile} mt-3 px-3.5 pb-1.5`}>
          {/* The legend floats so it sits inside the card's border, like a heading */}
          <legend className="float-left w-full pt-2.5 pb-1 text-[15px] font-semibold text-slate-900 dark:text-white">
            {t('tracker.log.whoSees')}
          </legend>
          {/* clear-both starts the choices under the floating legend; without it the first one is squeezed beside it */}
          <div className="clear-both">
            {VISIBILITIES.map((option) => (
              <label
                key={option}
                className="flex cursor-pointer items-start gap-3 border-t border-slate-100 py-2.5 dark:border-slate-800"
              >
                <input
                  type="radio"
                  name="visibility"
                  value={option}
                  checked={session.visibility === option}
                  onChange={() => update({ ...session, visibility: option })}
                  className="mt-0.5 size-5 shrink-0 accent-accent-700 dark:accent-accent-400"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 text-[15px] font-medium text-slate-900 dark:text-white">
                    {t(`tracker.visibility.${option}`)}
                    {option === defaultVisibility && (
                      <span className="rounded-full bg-slate-100 px-2 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {t('tracker.log.yourDefault')}
                      </span>
                    )}
                  </span>
                  <span className="block text-[13px] leading-snug text-slate-500 dark:text-slate-400">{hintFor(option)}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-3">
          <label htmlFor="session-note" className="block text-[15px] font-semibold text-slate-900 dark:text-white">
            {t('tracker.log.sessionNote')}{' '}
            <span className="font-normal text-slate-500 dark:text-slate-400">{t('tracker.log.optional')}</span>
          </label>
          <textarea
            id="session-note"
            rows={2}
            maxLength={1000}
            disabled={busy}
            value={session.note}
            onChange={(event) => update({ ...session, note: event.target.value })}
            placeholder={t('tracker.log.sessionNotePlaceholder')}
            className={`${textInput} resize-none`}
          />
        </div>

        {issues.length > 0 && (
          <div className="mt-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
            <p className="font-semibold">{t('tracker.log.problems.title')}</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {issues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          </div>
        )}
        {error && (
          <p role="alert" className={`${formError} mt-3`}>
            {error}
          </p>
        )}
        {offline && (
          <div ref={scrollIntoSight} role="alert" className="mt-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
            <p className="font-semibold">{t('tracker.log.offlineTitle')}</p>
            <p className="mt-1">{t('tracker.log.offlineText')}</p>
          </div>
        )}
      </div>

      <LogFooter>
        <button type="button" disabled={issues.length > 0 || busy} onClick={() => save(session)} className={bigAccentButton}>
          {phase === 'saving' ? t('tracker.log.saving') : t('tracker.log.save')}
        </button>
        <p aria-live="polite" className="mt-1.5 text-center text-xs text-slate-500 dark:text-slate-400">
          {phase === 'saving' ? t('auth.wakeNote') : t('tracker.log.keptUntilSaved')}
        </p>
      </LogFooter>
    </div>
  )
}
