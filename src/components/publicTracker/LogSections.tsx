import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { KudosSummary, PublicSession, PublicTracker } from '../../lib/publicTracker'
import ActivityTile from '../dashboard/ActivityTile'
import PyramidTile from '../dashboard/PyramidTile'
import { secondaryButton } from '../buttonStyles'
import { formError } from '../formStyles'
import FeedCard from './FeedCard'
import KudosButton from './KudosButton'
import RecordsTile from './RecordsTile'
import StatTiles from './StatTiles'

type Props = {
  page: PublicTracker
  sessions: PublicSession[] // the first page and any older ones loaded since
  hasMore: boolean
  loadingMore: boolean
  moreError: string | null
  onLoadOlder: () => void
  canGiveKudos: boolean // a member looking at someone else's log
  onKudos: (sessionId: number, kudos: KudosSummary) => void
  aside?: ReactNode // under the records and the pyramid in the side column
}

// A training log as other people see it: the four numbers, a year of activity, then the sessions with
// the records and the pyramid beside them. The tracker page (the owner's log) and members' pages
// (/u/handle) are the same apart from their heading and the end of the side column.
export default function LogSections({ page, sessions, hasMore, loadingMore, moreError, onLoadOlder, canGiveKudos, onKudos, aside }: Props) {
  const { t } = useTranslation()
  return (
    <>
      <StatTiles page={page} />
      <ActivityTile
        activity={page.activity}
        today={page.today}
        aside={<p className="text-sm text-slate-500 dark:text-slate-400">{t('publicTracker.activityAside')}</p>}
      />

      {/* The feed and the side column sit side by side on a wide screen, and the side column
          goes under the feed on a narrow one */}
      <div className="flex flex-wrap items-start gap-8">
        <section aria-labelledby="feed-title" className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
          <h2 id="feed-title" className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            {t('publicTracker.recentSessions')}
          </h2>
          {sessions.length === 0 && <p className="text-slate-500 dark:text-slate-400">{t('publicTracker.noSessions')}</p>}
          {sessions.map((session) => (
            <FeedCard
              key={session.id}
              session={session}
              viewer={page.viewer}
              footer={<KudosButton session={session} canGive={canGiveKudos} onChange={onKudos} />}
            />
          ))}
          {moreError && (
            <p role="alert" className={formError}>
              {moreError}
            </p>
          )}
          {hasMore && (
            <button
              type="button"
              disabled={loadingMore}
              onClick={onLoadOlder}
              className={`${secondaryButton} self-start disabled:cursor-wait disabled:opacity-60`}
            >
              {loadingMore ? t('publicTracker.loadingOlder') : t('publicTracker.showOlder')}
            </button>
          )}
        </section>

        <aside className="flex min-w-0 flex-[1_1_280px] flex-col gap-4">
          <RecordsTile lifts={page.lifts} hardestSend={page.hardestSend} />
          <PyramidTile pyramid={page.pyramid} emptyText={t('publicTracker.noPyramid')} />
          {aside}
        </aside>
      </div>
    </>
  )
}
