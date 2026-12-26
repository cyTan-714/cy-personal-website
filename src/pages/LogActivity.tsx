import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router'
import { secondaryButton } from '../components/buttonStyles'
import { fieldLabel, textInput } from '../components/formStyles'
import LogFooter from '../components/tracker/LogFooter'
import LogHeader from '../components/tracker/LogHeader'
import ActivityForm from '../components/tracker/activity/ActivityForm'
import { bigAccentButton } from '../components/tracker/trackerStyles'
import { usePageMeta } from '../hooks/usePageMeta'
import { activityTitle } from '../lib/pendingActivity'
import { clearPending, findProblems, loadPending, savePending, withActivity, type PendingSession } from '../lib/pendingSession'

// What's still missing is listed under the form, often below the screen's edge on a phone, so it scrolls
// into sight when it appears. Outside the component, so it's the same function on every render and React
// only calls it then (a callback ref, as in LogFinish).
function scrollIntoSight(node: HTMLElement | null) {
  node?.scrollIntoView({ block: 'center', behavior: 'smooth' })
}

// Adding a session of another sport, always afterwards: badminton, a swim, Muay Thai, a ride, yoga or an
// activity of your own, each with its own fields. Then the usual wrap-up (LogFinish) saves it. Like
// every logging screen, it's kept on this device as you go.
export default function LogActivity() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const id = useId()
  const [session, setSession] = useState(() => loadPending())
  const [now] = useState(() => Date.now())
  const [tried, setTried] = useState(false) // Review was tapped, so what's missing shows
  const [discarding, setDiscarding] = useState(false) // Discard session was tapped: it asks first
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

  // On phones the bottom padding keeps the end of the page clear of Review
  return (
    <div className="max-sm:pb-60">
      <meta name="robots" content="noindex" />
      <LogHeader backTo="/dashboard" backLabel={t('tracker.log.backHomeKept')} title={pageTitle} />

      <div className="mt-3 max-w-2xl space-y-4 sm:mt-6">
        <ActivityForm activity={activity} onChange={(next) => update(withActivity(session, next, Date.now()))} />

        <div>
          <label htmlFor={`${id}-title`} className={fieldLabel}>
            {t('tracker.foot.title')}
          </label>
          <input
            id={`${id}-title`}
            type="text"
            maxLength={60}
            autoComplete="off"
            value={session.title}
            onChange={(event) => update({ ...session, title: event.target.value })}
            className={textInput}
          />
        </div>

        {problems.length > 0 && (
          <div ref={scrollIntoSight} role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
            <p className="font-semibold">{t('tracker.log.problems.title')}</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* The same bar as a run's: Discard session, which asks first, and Review */}
      <LogFooter>
        {discarding ? (
          <div className="mb-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center">
            <p className="w-full text-sm text-slate-900 dark:text-white">{t('tracker.log.discardConfirm')}</p>
            <button type="button" onClick={discard} className={secondaryButton}>
              {t('tracker.log.discardYes')}
            </button>
            <button type="button" autoFocus onClick={() => setDiscarding(false)} className={secondaryButton}>
              {t('tracker.log.discardNo')}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setDiscarding(true)}
            className="mb-2 flex min-h-13 w-full items-center justify-center rounded-2xl border border-red-300 bg-white px-4 text-base font-semibold text-red-700 transition hover:bg-red-50 dark:border-red-900 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950"
          >
            {t('tracker.log.discard')}
          </button>
        )}
        <button type="button" onClick={() => review(session)} className={bigAccentButton}>
          {t('tracker.foot.review')}
        </button>
        <p className="mt-1.5 text-center text-xs text-slate-500 dark:text-slate-400">{t('tracker.foot.chooseNext')}</p>
      </LogFooter>
    </div>
  )
}
