import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router'
import { accentButton } from '../components/buttonStyles'
import LogFooter from '../components/tracker/LogFooter'
import LogHeader from '../components/tracker/LogHeader'
import PlaceChooser from '../components/tracker/PlaceChooser'
import ProblemDialog from '../components/tracker/ProblemDialog'
import ProblemList from '../components/tracker/ProblemList'
import ProblemLogger from '../components/tracker/ProblemLogger'
import SessionEnd from '../components/tracker/SessionEnd'
import WhenCard from '../components/tracker/WhenCard'
import { bigAccentButton, quietLink, statLabel, statTile, statValue } from '../components/tracker/trackerStyles'
import { usePageMeta } from '../hooks/usePageMeta'
import {
  boulderTotals,
  clearPending,
  gradesOf,
  loadPending,
  savePending,
  toPendingPlace,
  withPastTimes,
  type PendingClimb,
  type PendingSession,
} from '../lib/pendingSession'
import { formatClock, gradeLabel, placeName, type PlaceListItem } from '../lib/tracker'

// Longer than this, the timer was left running: the session is saved without a length
const MAX_LENGTH_MS = 12 * 60 * 60 * 1000

// A bouldering session, logged live (a clock runs) or added afterwards (it asks when it was first).
// Each problem goes in with the logger right on the page; tapping one in the list changes it.
export default function LogBoulder() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  // The session comes from this device's storage, where the start sheet put it
  const [session, setSession] = useState(() => loadPending())
  usePageMeta({ title: session?.mode === 'past' ? t('tracker.bouldering.pastTitle') : t('tracker.bouldering.liveTitle') })
  const [now, setNow] = useState(() => Date.now())
  const [changing, setChanging] = useState<string | null>(null) // the problem you tapped to change
  const [changingPlace, setChangingPlace] = useState(false)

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
  // The logger starts on the grade you logged last, or the easiest one
  const lastGrade = session.climbs.at(-1)?.grade ?? grades[0]?.grade ?? ''
  // A session added afterwards shows its problems once you've said when it was
  const timed = live || session.startedAt !== null
  const place = session.place ? placeName(session.place) : null

  // Every change goes to the screen and to this device's storage at once. Changing anything means
  // you're still logging, so a Finish from before no longer counts.
  function update(next: PendingSession) {
    const current = { ...next, reviewing: false, endedAt: next.mode === 'live' ? null : next.endedAt }
    setSession(current)
    savePending(current)
  }

  function logClimb(current: PendingSession, climb: PendingClimb) {
    update({ ...current, climbs: [...current.climbs, climb] })
  }

  function saveClimb(current: PendingSession, climb: PendingClimb) {
    update({ ...current, climbs: current.climbs.map((item) => (item.id === climb.id ? climb : item)) })
    setChanging(null)
  }

  function removeClimb(current: PendingSession, id: string) {
    update({ ...current, climbs: current.climbs.filter((item) => item.id !== id) })
    setChanging(null)
  }

  // Before the first problem, the grade system follows the place. After it, the problems you've
  // logged keep the session in its grade system.
  function changePlace(current: PendingSession, picked: PlaceListItem) {
    const gradeSystem = current.climbs.length === 0 ? picked.gradeSystem : current.gradeSystem
    update({ ...current, place: toPendingPlace(picked), gradeSystem })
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

  const elapsed = live && session.startedAt ? Math.max(0, Math.floor((now - Date.parse(session.startedAt)) / 1000)) : 0
  const newestFirst = [...session.climbs].reverse()
  const editing = changing === null ? undefined : session.climbs.find((climb) => climb.id === changing)

  // Added afterwards, the bottom padding keeps the end of the page clear of Review on phones
  return (
    <div className={!live && timed ? 'max-sm:pb-28' : undefined}>
      <meta name="robots" content="noindex" />
      <LogHeader
        backTo="/dashboard"
        backLabel={live ? t('tracker.log.backHome') : t('tracker.log.backHomeKept')}
        title={session.title}
        subtitle={
          live ? (
            <>
              <span aria-hidden="true" className="mr-1.5 inline-block size-1.5 rounded-full bg-accent-500 align-[1px]" />
              {/* The clock changes every second, so it isn't announced */}
              {place ? `${formatClock(elapsed)} · ${place}` : formatClock(elapsed)}
            </>
          ) : place ? (
            `${t('tracker.log.doneEarlier')} · ${place}`
          ) : (
            t('tracker.log.doneEarlier')
          )
        }
        action={
          live ? (
            <button type="button" onClick={() => finish(session)} className={`${accentButton} shrink-0`}>
              {t('tracker.log.finish')}
            </button>
          ) : undefined
        }
      />

      <div className="max-w-2xl">
        {!live && (
          <WhenCard
            past={session.past}
            set={session.startedAt !== null}
            busyText=""
            onFirstSet={(times, startedAt, endedAt) => update({ ...session, past: times, startedAt, endedAt })}
            onChange={(times) => update(withPastTimes(session, times, Date.now()))}
          />
        )}

        {timed && (
          <>
            <dl className={`grid grid-cols-3 gap-2 ${live ? 'mt-3 sm:mt-6' : 'mt-3'}`}>
              <div className={statTile}>
                <dt className={statLabel}>{t('tracker.bouldering.sends')}</dt>
                <dd className={statValue}>{totals.sends}</dd>
              </div>
              <div className={statTile}>
                <dt className={statLabel}>{t('tracker.bouldering.hardest')}</dt>
                <dd className={statValue}>{totals.hardest ? gradeLabel(t, system, totals.hardest) : '–'}</dd>
              </div>
              <div className={statTile}>
                <dt className={statLabel}>{t('tracker.bouldering.flashes')}</dt>
                <dd className="font-display text-[22px] leading-tight font-semibold text-amber-700 tabular-nums dark:text-amber-300">
                  {totals.flashes}
                </dd>
              </div>
            </dl>

            {/* A new grade system (another place, before the first problem) starts the logger afresh */}
            <ProblemLogger
              key={system}
              system={system}
              grades={grades}
              defaultGrade={lastGrade}
              live={live}
              onLog={(climb) => logClimb(session, climb)}
            />

            <section aria-labelledby="problems-title" className="mt-4">
              <h2 id="problems-title" className="font-sans text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">
                {t('tracker.bouldering.problemsNewestFirst', { count: totals.problems })}
              </h2>
              {newestFirst.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t('tracker.bouldering.noProblems')}</p>
              ) : (
                <ProblemList climbs={newestFirst} system={system} onOpen={setChanging} />
              )}
            </section>

            <SessionEnd onDiscard={discard}>
              <button type="button" onClick={() => setChangingPlace(true)} className={quietLink}>
                {t('tracker.bouldering.changePlace')}
              </button>
            </SessionEnd>
          </>
        )}
      </div>

      {!live && timed && (
        <LogFooter>
          <button type="button" onClick={() => finish(session)} className={bigAccentButton}>
            {t('tracker.log.reviewProblems', { count: totals.problems })}
          </button>
        </LogFooter>
      )}

      {editing && (
        <ProblemDialog
          system={system}
          grades={grades}
          climb={editing}
          defaultGrade={editing.grade}
          onSave={(climb) => saveClimb(session, climb)}
          onRemove={() => removeClimb(session, editing.id)}
          onClose={() => setChanging(null)}
        />
      )}
      {changingPlace && (
        <PlaceChooser
          title={t('tracker.bouldering.changePlace')}
          currentPlaceId={session.place?.id ?? null}
          onPick={(picked) => changePlace(session, picked)}
          onClose={() => setChangingPlace(false)}
        />
      )}
    </div>
  )
}
