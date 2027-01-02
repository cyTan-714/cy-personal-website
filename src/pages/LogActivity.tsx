import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router'
import ParkStage from '../components/park/ParkStage'
import ScoreBoard from '../components/park/ScoreBoard'
import Scene from '../components/scene/Scene'
import ActivityForm from '../components/tracker/activity/ActivityForm'
import YardEnd from '../components/yard/YardEnd'
import { usePageMeta } from '../hooks/usePageMeta'
import { activityTitle, scoreLine } from '../lib/pendingActivity'
import { clearPending, findProblems, loadPending, savePending, withActivity, type PendingSession } from '../lib/pendingSession'

// What's still missing is listed under the form, often below the screen's edge on a phone, so it scrolls
// into sight when it appears. Outside the component, so it's the same function on every render and React
// only calls it then (a callback ref, as in LogFinish).
function scrollIntoSight(node: HTMLElement | null) {
  node?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
}

// Adding a session of another sport, always afterwards: badminton, a swim, Muay Thai, a ride, yoga or an
// activity of your own, each with its own fields. Then the usual wrap-up (LogFinish) saves it. Like
// every logging screen, it's kept on this device as you go. The page is Pip's park (Part 182): a scoreboard that fills in while you
// type, with Pip on top of it doing your sport, and the form on cream cards, or on a wooden board on computers.
export default function LogActivity() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const id = useId()
  const [session, setSession] = useState(() => loadPending())
  const [now] = useState(() => Date.now())
  const [tried, setTried] = useState(false) // Review was tapped, so what's missing shows
  const activity = session?.activity ?? null
  const pageTitle = !activity
    ? t('tracker.logSession')
    : activity.own
      ? t('tracker.activity.addNamed', { name: activity.own.name })
      : t(`tracker.activity.add.${activity.sport}`)
  usePageMeta({ title: pageTitle })

  if (!session || !activity) {
    return <Navigate to="/dashboard/log" replace />
  }
  const problems = tried ? findProblems(session, now) : []

  // Every change goes to the screen and to this device's storage at once
  function update(next: PendingSession) {
    const current = { ...next, reviewing: false }
    setSession(current)
    savePending(current)
  }

  function discard() {
    clearPending()
    navigate('/dashboard/log')
  }

  function review(current: PendingSession) {
    setTried(true)
    if (!current.activity || findProblems(current, Date.now()).length > 0) return
    // A title you emptied goes back to the one it gives itself
    const title = current.title.trim() || activityTitle(current.activity)
    const next = { ...withActivity({ ...current, title }, current.activity, Date.now()), reviewing: true }
    setSession(next)
    savePending(next)
    navigate('/dashboard/log/finish')
  }

  const score = scoreLine(activity)
  // The sign has the sport's short name, or the name you gave your own activity
  const name = activity.sport === 'other' ? activity.own?.name || activity.newName.trim() || t('tracker.activity.ownLine') : t(`tracker.activity.names.${activity.sport}`)

  return (
    <Scene
      look="park"
      title={name}
      fit={name.length > 17 ? 'longest' : name.length > 11 ? 'long' : undefined}
      back={{ to: '/dashboard', label: t('tracker.tabs.home'), long: t('tracker.log.backHomeKept') }}
    >
      <ParkStage sport={activity.sport} cheer={score.known} />
      <ScoreBoard score={score} />

      <div className="cream park-board">
        <div className="park-sheet">
          <ActivityForm activity={activity} onChange={(next) => update(withActivity(session, next, Date.now()))} />

          <div className="park-title">
            <label htmlFor={`${id}-title`}>{t('tracker.foot.title')}</label>
            <input
              id={`${id}-title`}
              type="text"
              maxLength={60}
              autoComplete="off"
              value={session.title}
              onChange={(event) => update({ ...session, title: event.target.value })}
            />
          </div>
        </div>

        {problems.length > 0 && (
          <div ref={scrollIntoSight} role="alert" className="foot-note">
            <b>{t('tracker.log.problems.title')}</b>
            <ul>
              {problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          </div>
        )}
        <button type="button" onClick={() => review(session)} className="foot-review">
          {t('tracker.foot.review')}
        </button>
      </div>

      <YardEnd onDiscard={discard} />
    </Scene>
  )
}
