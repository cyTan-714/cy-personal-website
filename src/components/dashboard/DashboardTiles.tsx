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
  signs: boolean // the wooden signs already show your week, streak, body weight and latest sessions (phones)
}

// The dashboard's numbers, in rows of tiles that wrap on smaller screens: this week, the streak
// and body weight; the year of activity; then the grade pyramid, records and recent sessions.
// The first row is a grid: below lg, This week takes the full width and Streak and Body weight share
// the row under it; from lg up, all three sit in one row (This week twice as wide). From 1024px the
// rows step aside (lg:contents) and each tile takes its place in Home's grid by its desk-* name (Part 97).
// On phones the island's signs (Part 136) take over four of them, so those are left out.
export default function DashboardTiles({ dashboard, weight, signs }: Props) {
  return (
    <>
      {!signs && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-[2fr_1fr_1fr] lg:contents">
          <ThisWeekTile week={dashboard.thisWeek} today={dashboard.today} className="desk-tw col-span-2 lg:col-span-1" />
          <StreakTile
            streak={dashboard.streak}
            target={dashboard.thisWeek.target}
            days={dashboard.activity.days}
            thisWeek={dashboard.thisWeek.from}
            className="desk-st"
          />
          <BodyWeightTile weight={weight} className="desk-bw" />
        </div>
      )}
      <ActivityTile activity={dashboard.activity} today={dashboard.today} className="desk-act" />
      <div className="flex flex-wrap gap-4 lg:contents">
        <PyramidTile pyramid={dashboard.pyramid} className="desk-gp flex-[1_1_280px]" />
        <RecordsTile records={allRecords(dashboard)} className="desk-pr flex-[1_1_280px]" />
        {!signs && <RecentTile sessions={dashboard.recentSessions} className="desk-rc flex-[1_1_320px]" />}
      </div>
    </>
  )
}
