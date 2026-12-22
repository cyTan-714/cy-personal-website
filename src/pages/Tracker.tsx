import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/authContext'
import ViewerNote from '../components/publicTracker/ViewerNote'
import WorldLog from '../components/world/WorldLog'
import WorldLogStats from '../components/world/WorldLogStats'
import { worldError } from '../components/world/worldForm'
import { usePageMeta } from '../hooks/usePageMeta'
import { usePublicLog } from '../hooks/usePublicLog'
import { getOlderSessions, getPublicTracker, trackerFeed } from '../lib/publicTracker'

// Pip lifting a dumbbell (CY's World, Part 119), drawn by CY's image generator and cut out
const IMG = '/images/world/tracker'

// The public tracker page: the site owner's training log, for anyone to see. Each viewer gets the
// sessions they may see (the API decides, see SessionAccess.cs): visitors the summary and public ones,
// signed-in members the community ones too, all in full. A member can switch to the visitors' view
// to check what's public. Members' own pages (/u/handle, MemberPage.tsx) work the same way, in the
// tracker's look; this one is Pip's training yard in CY's World (world-log in index.css).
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
    <div className="world-log">
      <div className="world-log-top">
        <div className="world-log-head">
          <p className="world-accent-text text-sm font-bold tracking-[0.08em] uppercase">{t('publicTracker.eyebrow')}</p>
          <h1 className="world-title world-dot-title world-log-title mt-2">{t('publicTracker.title')}</h1>
        </div>
        <p className="world-log-intro">{t('publicTracker.intro')}</p>
        <img
          src={`${IMG}/pip-dumbbell-320.webp`}
          srcSet={`${IMG}/pip-dumbbell-320.webp 320w, ${IMG}/pip-dumbbell-640.webp 640w`}
          sizes="(min-width: 1024px) 18rem, 9rem"
          width={320}
          height={282}
          alt=""
          className="world-art world-log-pip"
        />
        {page && <WorldLogStats page={page} />}
      </div>

      {/* Signed in, you see more than visitors do, so the page says so and lets you check their view */}
      <ViewerNote viewer={page?.viewer ?? null} asVisitor={log.asVisitor} onSwitch={log.switchView} />

      {!page && !log.missing && !log.error && (
        <div aria-live="polite">
          <p>{t('publicTracker.loading')}</p>
          <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
        </div>
      )}
      {log.missing && <p>{t('publicTracker.missing')}</p>}
      {log.error && (
        <div className="flex flex-wrap items-center gap-4">
          <p role="alert" className={worldError}>
            {log.error}
          </p>
          <button type="button" onClick={log.retry} className="world-btn">
            {t('tracker.dashboard.tryAgain')}
          </button>
        </div>
      )}

      {page && <WorldLog page={page} log={log} canGiveKudos={canGiveKudos} />}
    </div>
  )
}
