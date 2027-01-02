import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router'
import BoulderLogger from '../components/boulder/BoulderLogger'
import BoulderStage from '../components/boulder/BoulderStage'
import BoulderTags from '../components/boulder/BoulderTags'
import Scene from '../components/scene/Scene'
import PlaceChooser from '../components/tracker/PlaceChooser'
import ProblemDialog from '../components/tracker/ProblemDialog'
import WhenCard from '../components/tracker/WhenCard'
import YardEnd from '../components/yard/YardEnd'
import { usePageMeta } from '../hooks/usePageMeta'
import { signFit } from '../lib/community'
import {
  boulderTotals,
  clearPending,
  gradesOf,
  loadPending,
  readPastTimes,
  savePending,
  toPendingPlace,
  withPastTimes,
  type PendingClimb,
  type PendingSession,
} from '../lib/pendingSession'
import { dayLabel, formatClock, formatTime, gradeLabel, placeName, type PlaceListItem } from '../lib/tracker'

// Longer than this, the timer was left running: the session is saved without a length
const MAX_LENGTH_MS = 12 * 60 * 60 * 1000
// How long Pip is happy about a problem you sent
const CHEER_MS = 2500

// A bouldering session, logged live (a clock runs) or added afterwards (it asks when it was first), at Pip's boulder by
// the sea (Part 180). Each problem goes in on the big board and becomes a hold on the rock and a tag in the row under it;
// tapping a tag changes it.
export default function LogBoulder() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  // The session comes from this device's storage, where the Log page put it
  const [session, setSession] = useState(() => loadPending())
  usePageMeta({ title: session?.mode === 'past' ? t('tracker.bouldering.pastTitle') : t('tracker.bouldering.liveTitle') })
  const [now, setNow] = useState(() => Date.now())
  const [changing, setChanging] = useState<string | null>(null) // the problem you tapped to change
  const [changingPlace, setChangingPlace] = useState(false)
  const [changingWhen, setChangingWhen] = useState(false) // the day and time are open again, for a session done earlier
  const [whenReady, setWhenReady] = useState(true) // and can be closed: the time in them is a real one
  const [cheerAt, setCheerAt] = useState<number | null>(null) // when you last logged a send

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
  const hardest = totals.hardest ? gradeLabel(t, system, totals.hardest) : '–'
  const place = session.place ? placeName(session.place) : null

  // Every change goes to the screen and to this device's storage at once. Changing anything means
  // you're still logging, so a Finish from before no longer counts.
  function update(next: PendingSession) {
    const current = { ...next, reviewing: false, endedAt: next.mode === 'live' ? null : next.endedAt }
    setSession(current)
    savePending(current)
  }

  function logClimb(current: PendingSession, climb: PendingClimb) {
    if (climb.sent) setCheerAt(Date.now())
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
  const editing = changing === null ? undefined : session.climbs.find((climb) => climb.id === changing)
  const asking = !timed || changingWhen
  const ends = (
    <>
      {timed && (
        <button type="button" onClick={() => setChangingPlace(true)}>
          {t('tracker.bouldering.changePlace')}
        </button>
      )}
      {!live && timed && !changingWhen && (
        <button type="button" onClick={() => setChangingWhen(true)}>
          {t('tracker.bouldering.changeTime')}
        </button>
      )}
    </>
  )

  return (
    <>
      <Scene
        look="boulder"
        title={session.title}
        fit={signFit(session.title)}
        back={{ to: '/dashboard', label: t('tracker.tabs.home'), long: live ? t('tracker.log.backHome') : t('tracker.log.backHomeKept') }}
      >
        {/* The clock changes every second, so it isn't announced */}
        <p className="boulder-clock" data-words={!live || undefined}>
          {live ? formatClock(elapsed) : t('tracker.log.doneEarlier')}
        </p>
        {timed && (
          <button type="button" onClick={() => finish(session)} className="boulder-finish">
            {live ? t('tracker.log.finish') : t('tracker.log.review')}
          </button>
        )}
        <BoulderStage climbs={session.climbs} cheer={cheerAt !== null && now - cheerAt < CHEER_MS} />
        <dl className="boulder-totals">
          <div>
            <dt>{t('tracker.bouldering.sends')}</dt>
            <dd>{totals.sends}</dd>
          </div>
          <div>
            <dt>{t('tracker.bouldering.hardest')}</dt>
            <dd data-long={hardest.length > 4 || undefined}>{hardest}</dd>
          </div>
          <div>
            <dt>{t('tracker.bouldering.flashes')}</dt>
            <dd>{totals.flashes}</dd>
          </div>
        </dl>
        {asking ? (
          <section className="cream boulder-board yard-when">
            <WhenCard
              past={session.past}
              set={timed}
              busyText=""
              onFirstSet={(times, startedAt, endedAt) => update({ ...session, past: times, startedAt, endedAt })}
              onChange={(times) => {
                setWhenReady(readPastTimes(times, Date.now()).ok)
                update(withPastTimes(session, times, Date.now()))
              }}
            />
            {timed && (
              <button type="button" disabled={!whenReady} onClick={() => setChangingWhen(false)} className="yard-done" data-words>
                <span>{t('tracker.log.done')}</span>
              </button>
            )}
          </section>
        ) : (
          // A new grade system (another place, before the first problem) starts the logger afresh
          <BoulderLogger
            key={system}
            system={system}
            grades={grades}
            defaultGrade={lastGrade}
            place={place}
            live={live}
            onLog={(climb) => logClimb(session, climb)}
          />
        )}
        <BoulderTags
          climbs={session.climbs}
          system={system}
          empty={t(timed ? 'tracker.bouldering.noProblems' : 'tracker.bouldering.whenFirst')}
          onOpen={setChanging}
        />
        <YardEnd
          started={live || !session.startedAt ? undefined : `${dayLabel(session.startedAt)} · ${formatTime(session.startedAt)}`}
          onDiscard={discard}
        >
          {ends}
        </YardEnd>
      </Scene>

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
    </>
  )
}
