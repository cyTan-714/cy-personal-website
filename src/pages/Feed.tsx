import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import Dialog from '../components/Dialog'
import OfflineCard from '../components/OfflineCard'
import FeedAuthor from '../components/community/FeedAuthor'
import KudosFrom from '../components/community/KudosFrom'
import Neighbourhood from '../components/community/Neighbourhood'
import NoticeCard from '../components/community/NoticeCard'
import SearchBox from '../components/history/SearchBox'
import FeedCard from '../components/publicTracker/FeedCard'
import KudosButton from '../components/publicTracker/KudosButton'
import Scene from '../components/scene/Scene'
import { useNeighbours } from '../hooks/useNeighbours'
import { useOnline } from '../hooks/useOnline'
import { usePageMeta } from '../hooks/usePageMeta'
import { useRefreshOnReturn } from '../hooks/useRefreshOnReturn'
import { getFeed, withKudos, type FeedItem } from '../lib/feed'
import type { KudosSummary } from '../lib/publicTracker'
import { sessionTitle } from '../lib/tracker'

// Below this many neighbours there's nothing to look for: they're all in sight, or a swipe away
const WORTH_SEARCHING = 6

// The Community page (/dashboard/feed), Pip's neighbourhood (Part 162): a bay with a small island for you and for every
// member who shares something, and a notice board with everyone's shared sessions, newest first. Tapping one on the board
// opens all there is to see of it. Only approved members get here (RequireAuth), and the API checks again.
export default function Feed() {
  const { t } = useTranslation()
  usePageMeta({ title: t('community.title') })
  const [search, setSearch] = useState('')
  const [searching, setSearching] = useState(false) // phones: the search box is open, over the sign
  const islands = useNeighbours(search)
  const [openId, setOpenId] = useState<number | null>(null) // the session you tapped on the board
  const [hidden, setHidden] = useState(false) // why nobody can visit your island
  // Every session shown so far: the first page, then the older ones "See older" added
  const [items, setItems] = useState<FeedItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Goes up with each Try again, which makes the effect below load the feed again
  const [attempt, setAttempt] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreError, setMoreError] = useState<string | null>(null)
  const online = useOnline()

  useEffect(() => {
    let cancelled = false
    getFeed()
      .then((page) => {
        if (cancelled) return
        setItems(page.sessions)
        setHasMore(page.hasMore)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  function retry() {
    setError(null)
    setAttempt((count) => count + 1)
  }

  // Back after a while: the newest sessions again (older pages you opened go, as on a fresh visit)
  useRefreshOnReturn(() => {
    islands.reload()
    setMoreError(null)
    retry()
  })

  // The next page, older than the last session shown
  async function loadOlder() {
    const last = items?.at(-1)
    if (!last) return
    setLoadingMore(true)
    setMoreError(null)
    try {
      const page = await getFeed(last.session)
      setItems((shown) => [...(shown ?? []), ...page.sessions])
      setHasMore(page.hasMore)
    } catch (err) {
      setMoreError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoadingMore(false)
    }
  }

  function setKudos(sessionId: number, kudos: KudosSummary) {
    setItems((shown) => (shown ? withKudos(shown, sessionId, kudos) : shown))
  }

  // Phones: closing the search box brings everyone back
  function toggleSearch() {
    if (searching) setSearch('')
    setSearching(!searching)
  }

  const opened = items?.find(({ session }) => session.id === openId)
  const { shown } = islands
  const canSearch = search !== '' || (shown !== null && shown.count >= WORTH_SEARCHING)

  return (
    <>
      <Scene look="sea" title={t('community.title')} back={{ to: '/dashboard', label: t('tracker.tabs.home') }}>
        {canSearch && (
          <>
            <button type="button" aria-expanded={searching} onClick={toggleSearch} className="scene-add sea-find">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
                <path d={searching ? 'M18 6 6 18M6 6l12 12' : 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M20 20l-4-4'} />
              </svg>
              <span>{t(searching ? 'community.closeFind' : 'community.find')}</span>
            </button>
            <div className="sea-search" data-open={searching || undefined}>
              <SearchBox
                key={String(searching)}
                autoFocus={searching}
                text={search}
                onSearch={setSearch}
                label={t('community.findLabel')}
                placeholder={t('community.find')}
              />
            </div>
          </>
        )}

        {shown && (
          <Neighbourhood
            key={shown.search}
            you={shown.you}
            neighbours={shown.neighbours}
            count={shown.count}
            search={shown.search}
            onMore={islands.loadMore}
            onHidden={() => setHidden(true)}
          />
        )}
        {!shown && !islands.error && (
          <div aria-live="polite" className="scene-note sea-quiet">
            <p>{t('community.loadingIslands')}</p>
            <p>{t('auth.wakeNote')}</p>
          </div>
        )}
        {/* offline, the board says so for both */}
        {!shown && islands.error && (online || !error) && (
          <div className="scene-note sea-quiet">
            <p role="alert" className="scene-problem">
              {islands.error}
            </p>
            <button type="button" onClick={islands.reload} className="clay-button mt-2">
              {t('tracker.dashboard.tryAgain')}
            </button>
          </div>
        )}

        <section aria-labelledby="sea-newest" className="sea-board">
          <h2 id="sea-newest" className="sr-only">
            {t('community.newest')}
          </h2>
          {!items && !error && (
            <p aria-live="polite" className="scene-note">
              {t('community.loading')}
            </p>
          )}
          {error && !online && (
            <div className="cream sea-offline">
              <OfflineCard
                onRetry={() => {
                  islands.reload()
                  retry()
                }}
              />
            </div>
          )}
          {error && online && (
            <div className="scene-note">
              <p role="alert" className="scene-problem">
                {error}
              </p>
              <button type="button" onClick={retry} className="clay-button mt-2">
                {t('tracker.dashboard.tryAgain')}
              </button>
            </div>
          )}
          {items?.length === 0 && (
            <div className="scene-note">
              <h3 className="font-world text-lg font-extrabold">{t('community.emptyTitle')}</h3>
              <p className="mt-1">{t('community.emptyText')}</p>
              <Link to="/dashboard/settings" className="clay-button mt-3">
                {t('community.emptyLink')}
              </Link>
            </div>
          )}
          {items && items.length > 0 && (
            <ul>
              {items.map((item) => (
                <NoticeCard key={item.session.id} item={item} onOpen={() => setOpenId(item.session.id)} onKudos={setKudos} />
              ))}
            </ul>
          )}
          {moreError && (
            <p role="alert" className="scene-note scene-problem">
              {moreError}
            </p>
          )}
          {hasMore && (
            <button type="button" disabled={loadingMore} onClick={loadOlder} className="clay-button">
              {loadingMore ? t('publicTracker.loadingOlder') : t('community.older')}
            </button>
          )}
        </section>
      </Scene>

      {opened && (
        <Dialog wood sheet rise closeOnBackdrop title={sessionTitle(opened.session)} onClose={() => setOpenId(null)}>
          <div className="cream sea-opened">
            <FeedCard
              session={opened.session}
              viewer="member"
              startOpen
              header={<FeedAuthor author={opened.author} isYours={opened.isYours} />}
              footer={opened.isYours ? <KudosFrom givers={opened.kudosFrom} /> : <KudosButton session={opened.session} canGive onChange={setKudos} />}
            />
          </div>
        </Dialog>
      )}
      {hidden && (
        <Dialog wood sheet rise closeOnBackdrop title={t('community.hiddenTitle')} onClose={() => setHidden(false)}>
          <p className="leading-relaxed">{t('community.hiddenText')}</p>
          <Link to="/dashboard/settings" className="clay-button clay-orange mt-4 mb-2">
            {t('community.hiddenLink')}
          </Link>
        </Dialog>
      )}
    </>
  )
}
