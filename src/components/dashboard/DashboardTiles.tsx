import { allRecords, type Dashboard } from '../../lib/tracker'
import ActivityTile from './ActivityTile'
import PyramidTile from './PyramidTile'
import RecordsTile from './RecordsTile'

type Props = {
  dashboard: Dashboard
}

// The dashboard's numbers below the island on tablets, in tiles that wrap when they don't fit: the year of
// activity, then the grade pyramid and records. Computers and phones have them in Pip's garden (GardenStall, GardenTabs). Your week, streak,
// body weight and latest sessions are on the island's signs.
export default function DashboardTiles({ dashboard }: Props) {
  return (
    <>
      <ActivityTile activity={dashboard.activity} today={dashboard.today} />
      <div className="flex flex-wrap gap-4">
        <PyramidTile pyramid={dashboard.pyramid} className="flex-[1_1_280px]" />
        <RecordsTile records={allRecords(dashboard)} className="flex-[1_1_280px]" />
      </div>
    </>
  )
}
