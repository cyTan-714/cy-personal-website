import { allRecords, type Dashboard } from '../../lib/tracker'
import ActivityTile from './ActivityTile'
import PyramidTile from './PyramidTile'
import RecordsTile from './RecordsTile'

type Props = {
  dashboard: Dashboard
}

// The dashboard's numbers below the island, in tiles that wrap on smaller screens: the year of activity, then the
// grade pyramid and records. From 1024px the row steps aside (lg:contents) and each tile takes its place in Home's
// grid by its desk-* name (Part 97). Your week, streak, body weight and latest sessions are on the island's signs.
export default function DashboardTiles({ dashboard }: Props) {
  return (
    <>
      <ActivityTile activity={dashboard.activity} today={dashboard.today} className="desk-act" />
      <div className="flex flex-wrap gap-4 lg:contents">
        <PyramidTile pyramid={dashboard.pyramid} className="desk-gp flex-[1_1_280px]" />
        <RecordsTile records={allRecords(dashboard)} className="desk-pr flex-[1_1_280px]" />
      </div>
    </>
  )
}
