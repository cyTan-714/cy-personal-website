import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useAuth } from '../../auth/authContext'
import type { usePublicLog } from '../../hooks/usePublicLog'
import type { PublicTracker } from '../../lib/publicTracker'
import ActivityGrid from '../dashboard/ActivityGrid'
import PyramidBars, { PyramidRange } from '../dashboard/PyramidBars'
import FeedCard from '../publicTracker/FeedCard'
import KudosButton from '../publicTracker/KudosButton'
import RecordsList from '../publicTracker/RecordsList'
import WorldRibbon, { type RibbonIconName } from './WorldRibbon'
import { worldError } from './worldForm'

type Props = {
  page: PublicTracker
  log: ReturnType<typeof usePublicLog>
  canGiveKudos: boolean // a member looking at the owner's log
}

// The training log on the public tracker page, as cards in CY's World (Part 119): a year of activity
// and the sessions on the left, the records, the grade pyramid and two notes on the right. Members'
// own pages (/u/handle) show the same things in the tracker's look, see LogSections.tsx.
// On a phone it's one column, with the records before the sessions: the list of sessions grows each
// time you load older ones, and would push the records far down.
export default function WorldLog({ page, log, canGiveKudos }: Props) {
  const { t } = useTranslation()
  const { auth } = useAuth()

  return (
    <div className="world-log-grid">
      <div className="world-log-col">
        <LogCard id="log-activity" icon="calendar" title={t('tracker.dashboard.activity')} aside={t('publicTracker.activityAside')} className="order-1">
          <ActivityGrid activity={page.activity} today={page.today} />
        </LogCard>

        <LogCard id="log-sessions" icon="dumbbell" title={t('publicTracker.recentSessions')} strap className="order-4">
          <div className="world-sessions">
            {log.sessions.length === 0 && <p>{t('publicTracker.noSessions')}</p>}
            {log.sessions.map((session) => (
              <FeedCard
                key={session.id}
                session={session}
                viewer={page.viewer}
                look="world"
                footer={<KudosButton session={session} canGive={canGiveKudos} onChange={log.setKudos} />}
              />
            ))}
            {log.moreError && (
              <p role="alert" className={worldError}>
                {log.moreError}
              </p>
            )}
            {log.hasMore && (
              <button
                type="button"
                disabled={log.loadingMore}
                onClick={log.loadOlder}
                className="world-btn self-start disabled:cursor-wait disabled:opacity-60"
              >
                {log.loadingMore ? t('publicTracker.loadingOlder') : t('publicTracker.showOlder')}
              </button>
            )}
          </div>
        </LogCard>
      </div>

      <div className="world-log-col">
        <LogCard id="log-records" icon="trophy" title={t('tracker.dashboard.records')} strap className="order-2">
          <RecordsList lifts={page.lifts} hardestSend={page.hardestSend} />
        </LogCard>

        <LogCard
          id="log-pyramid"
          icon="bars"
          title={t('tracker.dashboard.pyramid')}
          aside={page.pyramid && <PyramidRange pyramid={page.pyramid} />}
          className="order-3"
        >
          {page.pyramid ? <PyramidBars pyramid={page.pyramid} /> : <p className="text-sm">{t('publicTracker.noPyramid')}</p>}
        </LogCard>

        <LogCard id="log-about" icon="info" title={t('publicTracker.aboutTitle')} className="order-5">
          <p className="text-sm leading-relaxed">{t('publicTracker.aboutText')}</p>
          <Link to="/projects/exercise-tracker" className="world-text-link mt-1 -mb-2 inline-flex min-h-11 items-center text-sm">
            {t('publicTracker.howBuilt')}
          </Link>
        </LogCard>

        {/* The quiet way in for visitors, as sign-up isn't in the navbar. Signed in, there's nothing to show. */}
        {auth.status === 'signedOut' && (
          <LogCard id="log-join" icon="runner" title={t('publicTracker.joinTitle')} className="order-6">
            <p className="text-sm leading-relaxed">{t('publicTracker.joinText')}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link to="/sign-up" className="world-btn-main">
                {t('publicTracker.joinSignUp')}
              </Link>
              <Link to="/sign-in" className="world-text-link inline-flex min-h-11 items-center text-sm">
                {t('publicTracker.joinSignIn')}
              </Link>
            </div>
          </LogCard>
        )}
      </div>
    </div>
  )
}

type LogCardProps = {
  id: string
  icon: RibbonIconName
  title: string
  aside?: ReactNode // something small on the right, under the leather tab
  strap?: boolean // a leather strap on the right of the top edge
  className?: string // its place on a phone
  children: ReactNode
}

// A cream card with its heading on a leather tab
function LogCard({ id, icon, title, aside, strap = false, className = '', children }: LogCardProps) {
  return (
    <section aria-labelledby={id} className={`world-card world-log-card ${className}`}>
      {strap && <span aria-hidden="true" className="world-strap right-8" />}
      <WorldRibbon id={id} icon={icon}>
        {title}
      </WorldRibbon>
      {aside && <div className="world-log-aside">{aside}</div>}
      {children}
    </section>
  )
}
