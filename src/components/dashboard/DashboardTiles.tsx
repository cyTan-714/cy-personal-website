import type { Dashboard, WeightOverview } from '../../lib/tracker'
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
// and body weight; the year of activity; then the grade pyramid, records and recent sessions
export default function DashboardTiles({ dashboard, weight }: Props) {
  return (
    <>
      <div className="flex flex-wrap gap-4">
        <ThisWeekTile week={dashboard.thisWeek} today={dashboard.today} className="flex-[2_1_420px]" />
        <StreakTile
          streak={dashboard.streak}
          target={dashboard.thisWeek.target}
          days={dashboard.activity.days}
          thisWeek={dashboard.thisWeek.from}
          className="flex-[1_1_220px]"
        />
        <BodyWeightTile weight={weight} className="flex-[1_1_260px]" />
      </div>
      <ActivityTile activity={dashboard.activity} today={dashboard.today} />
      <div className="flex flex-wrap gap-4">
        <PyramidTile pyramid={dashboard.pyramid} className="flex-[1_1_280px]" />
        <RecordsTile records={dashboard.records} className="flex-[1_1_280px]" />
        <RecentTile sessions={dashboard.recentSessions} className="flex-[1_1_320px]" />
      </div>
    </>
  )
}
