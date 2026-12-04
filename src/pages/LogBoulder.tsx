import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router'
import BackLink from '../components/BackLink'
import { accentButton, secondaryButton } from '../components/buttonStyles'
import { plainTile } from '../components/layoutStyles'
import PastWhen from '../components/tracker/PastWhen'
import PlaceChooser from '../components/tracker/PlaceChooser'
import ProblemDialog from '../components/tracker/ProblemDialog'
import { holdSwatch } from '../components/tracker/holdColours'
import { usePageMeta } from '../hooks/usePageMeta'
import {
  boulderTotals,
  clearPending,
  gradesOf,
  loadPending,
  savePending,
  toPendingPlace,
  type PastTimes,
  type PendingClimb,
  type PendingSession,
} from '../lib/pendingSession'
import { formatClock, formatTime, gradeLabel, placeName, type PlaceListItem } from '../lib/tracker'

// Longer than this, the timer was left running: the session is saved without a length
const MAX_LENGTH_MS = 12 * 60 * 60 * 1000

const statBox = 'rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900'
const statLabel = 'text-xs font-medium text-slate-500 dark:text-slate-400'
const statValue = 'font-display text-xl font-semibold text-slate-900 tabular-nums dark:text-white'
const flashValue = 'font-display text-xl font-semibold text-amber-600 tabular-nums dark:text-amber-300'

// A bouldering session, logged live (a clock runs) or added afterwards (it asks when it was
// first). Each problem goes in through the "Log a problem" dialog; the newest shows first.
export default function LogBoulder() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  // The session comes from this device's storage, where the start page put it
  const [session, setSession] = useState(() => loadPending())
  usePageMeta({ title: session?.mode === 'past' ? t('tracker.bouldering.pastTitle') : t('tracker.bouldering.liveTitle') })
  const [now, setNow] = useState(() => Date.now())
  const [editingTimes, setEditingTimes] = useState(false)
  // 'new' while logging a problem, or the id of the problem being changed
  const [logging, setLogging] = useState<string | null>(null)
  const [changingPlace, setChangingPlace] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  // The clock moves on once a second
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  // No bouldering session here (saved, discarded, or never started): back to the start page
  if (!session || session.type !== 'bouldering' || session.gradeSystem === null) {
    return <Navigate to="/dashboard/log" replace />
  }
  const live = session.mode === 'live'
  const system = session.gradeSystem
  const grades = gradesOf(session)
  const totals = boulderTotals(session)
  // A new problem starts on the grade you logged last, or the easiest one
  const lastGrade = session.climbs.at(-1)?.grade ?? grades[0]?.grade ?? ''
  const showProblems = live || (session.startedAt !== null && !editingTimes)

  // Every change goes to the screen and to this device's storage at once. Changing anything means
  // you're still logging, so a Finish from before no longer counts.
  function update(next: PendingSession) {
    const current = { ...next, reviewing: false, endedAt: next.mode === 'live' ? null : next.endedAt }
    setSession(current)
    savePending(current)
  }

  function saveTimes(current: PendingSession, times: PastTimes, startedAt: string, endedAt: string | null) {
    update({ ...current, startedAt, endedAt, past: times })
  }

  function saveClimb(current: PendingSession, climb: PendingClimb) {
    const known = current.climbs.some((item) => item.id === climb.id)
    const climbs = known ? current.climbs.map((item) => (item.id === climb.id ? climb : item)) : [...current.climbs, climb]
    update({ ...current, climbs })
    setLogging(null)
  }

  function removeClimb(current: PendingSession, id: string) {
    update({ ...current, climbs: current.climbs.filter((item) => item.id !== id) })
    setLogging(null)
  }

  // Before the first problem, the grade system follows the place. After it, the problems you've
  // logged keep the session in its grade system.
  function changePlace(current: PendingSession, place: PlaceListItem) {
    const gradeSystem = current.climbs.length === 0 ? place.gradeSystem : current.gradeSystem
    update({ ...current, place: toPendingPlace(place), gradeSystem })
    setChangingPlace(false)
  }

  // Live: stops the clock. Both: opens the wrap-up screen. The session stays on this device until it's saved.
  function finish(current: PendingSession) {
    let endedAt = current.endedAt
    if (current.mode === 'live' && current.startedAt) {
      const ended = Date.now()
      endedAt = ended - Date.parse(current.startedAt) > MAX_LENGTH_MS ? null : new Date(ended).toISOString()
    }
    const finished = { ...current, endedAt, reviewing: true }
    setSession(finished)
    savePending(finished)
    navigate('/dashboard/log/finish')
  }

  function discard() {
    clearPending()
    navigate('/dashboard/log')
  }

  // "Flash", "Sent in 3 attempts" or "Not yet · 4 attempts"
  function outcome(climb: PendingClimb) {
    if (climb.sent && climb.attempts === 1) return t('tracker.bouldering.flash')
    return climb.sent
      ? t('tracker.bouldering.sentIn', { count: climb.attempts })
      : t('tracker.bouldering.notYet', { count: climb.attempts })
  }

  const elapsed = live && session.startedAt ? Math.max(0, Math.floor((now - Date.parse(session.startedAt)) / 1000)) : 0
  const newestFirst = [...session.climbs].reverse()
  const editing = logging === null || logging === 'new' ? undefined : session.climbs.find((climb) => climb.id === logging)

  return (
    <div className="space-y-6">
      <meta name="robots" content="noindex" />
      <BackLink to="/dashboard/log">{t('tracker.log.back')}</BackLink>

      <div className="flex max-w-2xl flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {!live && (
            <p className="text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">
              {t('tracker.log.pastEyebrow')}
            </p>
          )}
          <h1 className="mt-1 text-3xl leading-tight font-semibold tracking-tight text-slate-900 md:text-4xl dark:text-white">
            {session.title}
          </h1>
          {live && session.startedAt && (
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-slate-500 dark:text-slate-400">
              <span aria-hidden="true" className="size-2 rounded-full bg-accent-500" />
              {/* The clock changes every second, so screen readers aren't told about it */}
              <span className="font-display text-base font-semibold text-slate-900 tabular-nums dark:text-white">
                {formatClock(elapsed)}
              </span>
              <span>· {t('tracker.log.startedAt', { time: formatTime(session.startedAt) })}</span>
            </p>
          )}
        </div>
        {live && (
          <button type="button" onClick={() => finish(session)} className={accentButton}>
            {t('tracker.log.finish')}
          </button>
        )}
      </div>
      {live && <p className="-mt-3 max-w-2xl text-xs text-slate-500 dark:text-slate-400">{t('tracker.log.keptOnDevice')}</p>}

      {!live && (
        <PastWhen
          past={session.past}
          startedAt={session.startedAt}
          endedAt={session.endedAt}
          editing={editingTimes}
          onEditingChange={setEditingTimes}
          hasContent={session.climbs.length > 0}
          busyText=""
          onSave={(times, startedAt, endedAt) => saveTimes(session, times, startedAt, endedAt)}
        />
      )}

      {showProblems && (
        <>
          {/* Where you're climbing, and the grade system the problems are logged in. Tap to change the place. */}
          <button
            type="button"
            onClick={() => setChangingPlace(true)}
            className={`${plainTile} flex w-full max-w-2xl items-center gap-3 px-4 py-3 text-left transition hover:border-slate-300 dark:hover:border-slate-700`}
          >
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-slate-900 dark:text-white">
                {session.place ? placeName(session.place) : t('tracker.bouldering.noPlace')}
              </span>
              <span className="block text-sm text-slate-500 dark:text-slate-400">
                {t(`tracker.grading.${system}`)} · {t('tracker.bouldering.tapToChange')}
              </span>
            </span>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-slate-400">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>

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
              <dd className={flashValue}>{totals.flashes}</dd>
            </div>
          </dl>

          <button type="button" onClick={() => setLogging('new')} className={`${accentButton} w-full max-w-2xl`}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M5 12h14" />
              <path d="M12 5v14" />
            </svg>
            {t('tracker.bouldering.logProblem')}
          </button>

          <section aria-labelledby="problems-title" className="max-w-2xl">
            <h2 id="problems-title" className="font-sans text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">
              {t('tracker.bouldering.problemsNewestFirst', { count: totals.problems })}
            </h2>
            {newestFirst.length === 0 ? (
              <p className="mt-2 text-slate-500 dark:text-slate-400">{t('tracker.bouldering.noProblems')}</p>
            ) : (
              <ul className={`${plainTile} mt-2 divide-y divide-slate-200 dark:divide-slate-800`}>
                {newestFirst.map((climb) => {
                  const flash = climb.sent && climb.attempts === 1
                  return (
                    <li key={climb.id}>
                      <button
                        type="button"
                        onClick={() => setLogging(climb.id)}
                        className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left"
                      >
                        <span className="inline-flex h-8 min-w-14 shrink-0 items-center gap-1.5 rounded-lg bg-slate-100 px-2 font-display text-sm font-semibold text-slate-900 dark:bg-slate-800 dark:text-white">
                          <span
                            aria-hidden="true"
                            className={`size-2.5 shrink-0 rounded-full ${climb.holdColour ? holdSwatch[climb.holdColour] : 'border border-dashed border-slate-400'}`}
                          />
                          {climb.grade}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm text-slate-900 dark:text-white">{outcome(climb)}</span>
                          {climb.note && (
                            <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{climb.note}</span>
                          )}
                        </span>
                        <span className="sr-only">
                          {gradeLabel(t, system, climb.grade)}
                          {climb.holdColour ? `, ${t('tracker.bouldering.holds', { colour: t(`tracker.holdColours.${climb.holdColour}`) })}` : ''}
                          . {t('tracker.bouldering.tapToChangeProblem')}
                        </span>
                        <svg
                          aria-hidden="true"
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className={`shrink-0 ${flash ? 'text-amber-500' : climb.sent ? 'text-accent-700 dark:text-accent-400' : 'text-slate-400'}`}
                        >
                          {flash ? (
                            <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
                          ) : climb.sent ? (
                            <path d="M20 6 9 17l-5-5" />
                          ) : (
                            <circle cx="12" cy="12" r="8" />
                          )}
                        </svg>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <div className="flex max-w-2xl flex-wrap items-center gap-3 border-t border-slate-200 pt-6 dark:border-slate-800">
            <button type="button" onClick={() => finish(session)} className={accentButton}>
              {live ? t('tracker.log.finish') : t('tracker.log.review')}
            </button>
            {confirmDiscard ? (
              <>
                <span className="text-sm text-slate-900 dark:text-white">{t('tracker.log.discardConfirm')}</span>
                <button type="button" onClick={discard} className={secondaryButton}>
                  {t('tracker.log.discardYes')}
                </button>
                <button type="button" autoFocus onClick={() => setConfirmDiscard(false)} className={secondaryButton}>
                  {t('tracker.log.discardNo')}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDiscard(true)}
                className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-red-700 hover:underline dark:text-red-400"
              >
                {t('tracker.log.discard')}
              </button>
            )}
          </div>
        </>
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
