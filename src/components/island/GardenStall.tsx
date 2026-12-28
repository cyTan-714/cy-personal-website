import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsDark } from '../../hooks/useIsDark'
import { useInView } from '../../hooks/useInView'
import type { FeedItem } from '../../lib/feed'
import { pictureUrl } from '../../lib/island/map'
import { allRecords, formatDate, type Dashboard } from '../../lib/tracker'
import { weekLine } from '../../lib/weekLine'
import { Community, Pyramid, Records } from './GardenBoards'
import GardenPip from './GardenPip'
import YearInBloom from './YearInBloom'

type Props = {
  dashboard: Dashboard
  community: FeedItem[] | null // null when it couldn't load
}

// Pip's garden stall (Part 141): the bottom of Home on computers, under the island. One painted wooden stall with your
// week on its sign, your year in flowers on the wide board, and your grade pyramid, records and the Community on the
// three boards below. The painting is empty, and the words are ordinary text laid over its boards, sized to the stall
// (stall-* in index.css). Phones have the same boards one at a time (GardenTabs), and tablets have tiles (DashboardTiles,
// CommunityTile).
export default function GardenStall({ dashboard, community }: Props) {
  const { t } = useTranslation()
  const dark = useIsDark()
  const ref = useRef<HTMLElement>(null)
  // The flowers grow the first time you scroll here, and Pip is only drawn while you can see the stall
  const { visible, seen } = useInView(ref)

  return (
    <section ref={ref} aria-label={t('tracker.island.garden.label')} data-seen={seen ? '' : undefined} className="stall sign-wood">
      <img src={pictureUrl('stall', dark)} width={2480} height={1742} alt="" loading="lazy" decoding="async" draggable={false} />
      <div className="stall-panel stall-week">
        <p>{t('tracker.dashboard.weekEyebrow', { week: dashboard.thisWeek.week, weekday: formatDate(dashboard.today, { weekday: 'long' }) })}</p>
        <p>{weekLine(t, dashboard, 'home')}</p>
      </div>
      <YearInBloom activity={dashboard.activity} today={dashboard.today} />
      <Pyramid pyramid={dashboard.pyramid} />
      <Records records={allRecords(dashboard)} />
      <Community items={community} />
      <GardenPip visible={visible} />
    </section>
  )
}
