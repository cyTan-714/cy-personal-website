import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import PageHeader from '../components/PageHeader'
import SectionHeading from '../components/SectionHeading'
import { accentButton, secondaryButton } from '../components/buttonStyles'
import { tile } from '../components/layoutStyles'
import StartChoices from '../components/tracker/StartChoices'
import { usePageMeta } from '../hooks/usePageMeta'
import { usePendingSession } from '../hooks/usePendingSession'
import { clearPending, pendingTitle, resumePath } from '../lib/pendingSession'
import { formatTime, localDay } from '../lib/tracker'

// The kinds that need one more choice here before their form opens
const DETAIL_KINDS = ['gym', 'bouldering', 'run', 'hike'] as const

// The start page, for a link or a bookmark to /dashboard/log (the Log tab opens the same choices in
// a sheet). A session that's still in progress comes first, to continue or discard; otherwise, what
// you can start, now or done earlier.
export default function LogStart() {
  const { t } = useTranslation()
  usePageMeta({ title: t('tracker.logSession') })
  const pending = usePendingSession()
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  // ?day=2026-12-22&kind=gym: Add details on a day you marked as trained, and what you said you did
  const [searchParams] = useSearchParams()
  const day = searchParams.get('day') ?? ''
  const detailsFor = /^20[2-9]\d-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)) && day <= localDay(new Date()) ? { day, kind: DETAIL_KINDS.find((kind) => kind === searchParams.get('kind')) ?? null } : undefined

  // clearPending tells usePendingSession, so the page moves on to the choices by itself
  function discard() {
    clearPending()
    setConfirmDiscard(false)
  }

  function pendingStatus() {
    if (!pending) return ''
    if (pending.reviewing) return t('tracker.log.readyToSave')
    if (pending.mode === 'live' && pending.startedAt) return t('tracker.log.startedAt', { time: formatTime(pending.startedAt) })
    return t('tracker.log.beingAdded')
  }

  return (
    <div className="relative space-y-8 max-sm:space-y-6">
      <meta name="robots" content="noindex" />
      {/* Phones (Part 105): the gym scene peeks in behind the heading, day or night with the theme */}
      <div aria-hidden="true" className="start-hero hidden" />
      {/* ...so on phones the heading wraps beside it */}
      <div className="start-head relative">
      <PageHeader
        eyebrow={
          <p className="relative font-sans text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase max-sm:text-sm max-sm:text-accent-700 dark:text-slate-400 max-sm:dark:text-accent-400">
            {t('tracker.log.newSession')}
          </p>
        }
        title={t('tracker.log.startTitle')}
        intro={t('tracker.log.startIntro')}
      />
      </div>

      {pending ? (
        <section aria-labelledby="pending-title" className={`${tile} max-w-2xl p-6`}>
          <SectionHeading>{t('tracker.log.inProgress')}</SectionHeading>
          <p id="pending-title" className="mt-3 font-display text-xl font-semibold text-slate-900 dark:text-white">
            {pendingTitle(pending)}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">{pendingStatus()}</p>
          <p className="mt-3 text-sm">{t('tracker.log.keptOnDevice')}</p>
          {confirmDiscard ? (
            <div className="mt-5">
              <p className="text-sm text-slate-900 dark:text-white">{t('tracker.log.discardConfirm')}</p>
              <div className="mt-3 flex flex-wrap gap-3">
                <button type="button" onClick={discard} className={secondaryButton}>
                  {t('tracker.log.discardYes')}
                </button>
                <button type="button" autoFocus onClick={() => setConfirmDiscard(false)} className={accentButton}>
                  {t('tracker.log.discardNo')}
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to={resumePath(pending)} className={accentButton}>
                {t('tracker.log.continue')}
              </Link>
              <button type="button" onClick={() => setConfirmDiscard(true)} className={secondaryButton}>
                {t('tracker.log.discard')}
              </button>
            </div>
          )}
        </section>
      ) : (
        <div className="desk-slab desk-choices max-w-xl rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 max-sm:border-0 max-sm:bg-transparent max-sm:p-0 max-sm:dark:bg-transparent">
          <StartChoices headingLevel={2} detailsFor={detailsFor} />
        </div>
      )}
    </div>
  )
}
