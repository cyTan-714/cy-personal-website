import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useAuth } from '../auth/authContext'
import PageHeader from '../components/PageHeader'
import SectionHeading from '../components/SectionHeading'
import { secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import JoinTile from '../components/publicTracker/JoinTile'
import LogSections from '../components/publicTracker/LogSections'
import ViewerNote from '../components/publicTracker/ViewerNote'
import { usePageMeta } from '../hooks/usePageMeta'
import { usePublicLog } from '../hooks/usePublicLog'
import { getOlderSessions, getPublicTracker, trackerFeed } from '../lib/publicTracker'

// The public tracker page: the site owner's training log, for anyone to see. Each viewer gets the
// sessions they may see (the API decides, see SessionAccess.cs): visitors the summary and public ones,
// signed-in members the community ones too, all in full. A member can switch to the visitors' view
// to check what's public. Members' own pages (/u/handle, MemberPage.tsx) work the same way.
export default function Tracker() {
  const { t } = useTranslation()
  const { auth } = useAuth()
  usePageMeta({ title: t('publicTracker.title'), description: t('publicTracker.metaDescription') })
  // The API answers 404 until the site's owner is set (Site:OwnerEmail)
  const log = usePublicLog(getPublicTracker, trackerFeed, getOlderSessions)
  const { page } = log
  // Members can give the owner kudos; the owner can't give their own sessions any
  const isOwner = auth.status === 'signedIn' && auth.user.isOwner
  const canGiveKudos = page?.viewer === 'member' && !isOwner

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={
          <p className="font-sans text-xs font-semibold tracking-[0.08em] text-accent-700 uppercase dark:text-accent-400">
            {t('publicTracker.eyebrow')}
          </p>
        }
        title={t('publicTracker.title')}
        intro={t('publicTracker.intro')}
      />

      {/* Signed in, you see more than visitors do, so the page says so and lets you check their view */}
      <ViewerNote viewer={page?.viewer ?? null} asVisitor={log.asVisitor} onSwitch={log.switchView} />

      {!page && !log.missing && !log.error && (
        <div aria-live="polite" className="text-slate-500 dark:text-slate-400">
          <p>{t('publicTracker.loading')}</p>
          <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
        </div>
      )}
      {log.missing && <p className="text-slate-500 dark:text-slate-400">{t('publicTracker.missing')}</p>}
      {log.error && (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className={formError}>
            {log.error}
          </p>
          <button type="button" onClick={log.retry} className={secondaryButton}>
            {t('tracker.dashboard.tryAgain')}
          </button>
        </div>
      )}

      {page && (
        <LogSections
          page={page}
          sessions={log.sessions}
          hasMore={log.hasMore}
          loadingMore={log.loadingMore}
          moreError={log.moreError}
          onLoadOlder={log.loadOlder}
          canGiveKudos={canGiveKudos}
          onKudos={log.setKudos}
          aside={
            <>
              <section className="rounded-2xl bg-slate-100 p-6 dark:bg-slate-900/60">
                <SectionHeading>{t('publicTracker.aboutTitle')}</SectionHeading>
                <p className="mt-3 text-sm leading-relaxed">{t('publicTracker.aboutText')}</p>
                <Link
                  to="/projects/exercise-tracker"
                  className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-accent-700 hover:underline dark:text-accent-400"
                >
                  {t('publicTracker.howBuilt')}
                </Link>
              </section>
              <JoinTile />
            </>
          }
        />
      )}
    </div>
  )
}
