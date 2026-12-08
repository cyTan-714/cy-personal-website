import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useParams } from 'react-router'
import { useAuth } from '../auth/authContext'
import SectionHeading from '../components/SectionHeading'
import { secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import JoinTile from '../components/publicTracker/JoinTile'
import LogSections from '../components/publicTracker/LogSections'
import MemberAvatar from '../components/publicTracker/MemberAvatar'
import ViewerNote from '../components/publicTracker/ViewerNote'
import { usePageMeta } from '../hooks/usePageMeta'
import { usePublicLog } from '../hooks/usePublicLog'
import { getMemberOlderSessions, getMemberPage, memberFeed } from '../lib/publicTracker'

// A member's page, such as /u/aina: their training log, the same as the tracker page shows the owner's.
// Only members who chose a handle have one (Settings > Sharing). The key gives each handle its own copy
// of the page, so going from one member's page to another's starts afresh, like a new page load.
export default function MemberPage() {
  const { handle = '' } = useParams()
  const lowered = handle.toLowerCase()
  return <MemberLog key={lowered} handle={lowered} />
}

function MemberLog({ handle }: { handle: string }) {
  const { t } = useTranslation()
  const { auth } = useAuth()
  // The same functions on every render, so the page loads once and not on every render
  const fetchPage = useCallback((asVisitor: boolean) => getMemberPage(handle, asVisitor), [handle])
  const fetchOlder = useCallback<Parameters<typeof usePublicLog>[2]>(
    (last, asVisitor) => getMemberOlderSessions(handle, last, asVisitor),
    [handle],
  )
  const log = usePublicLog(fetchPage, memberFeed, fetchOlder)
  const member = log.page?.member
  const page = log.page?.page
  const name = member ? (member.name ?? t('publicTracker.aMember')) : `@${handle}`
  usePageMeta({ title: name, description: t('memberPage.metaDescription', { name }) })

  // The site owner's log is the tracker page, so their handle goes there
  if (member?.isOwner) return <Navigate to="/tracker" replace />

  // You can give kudos on other members' sessions, never your own
  const yours = auth.status === 'signedIn' && auth.user.handle?.toLowerCase() === handle
  const canGiveKudos = page?.viewer === 'member' && !yours

  return (
    <div className="space-y-8">
      <header className="flex items-center gap-4 sm:gap-5">
        {member && <MemberAvatar name={member.name} avatar={member.avatar} size="lg" />}
        <div className="min-w-0">
          <p className="font-sans text-xs font-semibold tracking-[0.08em] text-accent-700 uppercase dark:text-accent-400">
            {t('memberPage.eyebrow')}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold break-words text-slate-900 sm:text-4xl dark:text-white">{name}</h1>
          {member && <p className="mt-1 text-slate-500 dark:text-slate-400">@{member.handle}</p>}
        </div>
      </header>

      {/* Signed in, you see more than visitors do, so the page says so and lets you check their view */}
      <ViewerNote viewer={page?.viewer ?? null} asVisitor={log.asVisitor} onSwitch={log.switchView} />

      {!page && !log.missing && !log.error && (
        <div aria-live="polite" className="text-slate-500 dark:text-slate-400">
          <p>{t('memberPage.loading')}</p>
          <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
        </div>
      )}
      {log.missing && (
        <div className="space-y-3">
          <p className="text-slate-500 dark:text-slate-400">{t('memberPage.missing', { handle })}</p>
          <Link to="/tracker" className={secondaryButton}>
            {t('memberPage.toTracker')}
          </Link>
        </div>
      )}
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
                <SectionHeading>{t('memberPage.aboutTitle')}</SectionHeading>
                <p className="mt-3 text-sm leading-relaxed">{t('memberPage.aboutText', { name })}</p>
              </section>
              <JoinTile />
            </>
          }
        />
      )}
    </div>
  )
}
