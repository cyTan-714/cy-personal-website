import { allRecords, type Dashboard, type WeightOverview } from '../../lib/tracker'
import ActivityTile from './ActivityTile'
import BodyWeightTile from './BodyWeightTile'
import PyramidTile from './PyramidTile'
import RecentTile from './RecentTile'
import RecordsTile from './RecordsTile'
import StreakTile from './StreakTile'
import ThisWeekTile from './ThisWeekTile'

type Props = {
  dashboard: Dashboard
  weight: WeightOverview // the body-weight page's data, for the small weight chart
}

// The dashboard's numbers, in rows of tiles that wrap on smaller screens: this week, the streak
// and body weight; the year of activity; then the grade pyramid, records and recent sessions.
// The first row is a grid: below lg, This week takes the full width and Streak and Body weight share
// the row under it; from lg up, all three sit in one row (This week twice as wide).
export default function DashboardTiles({ dashboard, weight }: Props) {
  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-[2fr_1fr_1fr]">
        <ThisWeekTile week={dashboard.thisWeek} today={dashboard.today} className="col-span-2 lg:col-span-1" />
        <StreakTile
          streak={dashboard.streak}
          target={dashboard.thisWeek.target}
          days={dashboard.activity.days}
          thisWeek={dashboard.thisWeek.from}
        />
        <BodyWeightTile weight={weight} />
      </div>
      <ActivityTile activity={dashboard.activity} today={dashboard.today} />
      <div className="flex flex-wrap gap-4">
        <PyramidTile pyramid={dashboard.pyramid} className="flex-[1_1_280px]" />
        <RecordsTile records={allRecords(dashboard)} className="flex-[1_1_280px]" />
        <RecentTile sessions={dashboard.recentSessions} className="flex-[1_1_320px]" />
      </div>
    </>
  )
}
