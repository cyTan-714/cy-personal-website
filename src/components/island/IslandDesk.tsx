import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useOutletContext } from 'react-router'
import { useIslandPlace } from '../../hooks/useIslandPlace'
import { before } from '../../lib/island/moments'
import type { PendingSession } from '../../lib/pendingSession'
import type { Dashboard, WeightOverview, WorkoutListItem } from '../../lib/tracker'
import type { TrackerOutlet } from '../../lib/trackerRoutes'
import AskButton from './AskButton'
import HowItGrows from './HowItGrows'
import IslandHello from './IslandHello'
import { RecentSign, StreakSign, WeekSign, WeightSign } from './IslandSigns'
import IslandView from './IslandView'
import PlaceCard from './PlaceCard'

type Props = {
  dashboard: Dashboard
  weight: WeightOverview
  name: string
  pending: PendingSession | null
  upNext: WorkoutListItem | null
  buttons: ReactNode // the coach's note and the accent colour
}

// The top of Home on computers (Part 138): the whole island fills the first screen, with your signs on both
// sides of it. Choosing a place flies there; the signs step aside, and a panel tells about that place.
export default function IslandDesk({ dashboard, weight, name, pending, upNext, buttons }: Props) {
  const { t } = useTranslation()
  const { openStart } = useOutletContext<TrackerOutlet>()
  const { place, map, moments, onSight, goTo, openMap } = useIslandPlace(dashboard, true)
  const [asked, setAsked] = useState(false)
  const island = dashboard.island && before(dashboard.island, moments.waiting)
  const card = { island, week: dashboard.thisWeek, pending, upNext, onLog: openStart }

  return (
    <div className="island-stage sign-wood" data-map={map ? '' : undefined}>
      <IslandView dashboard={dashboard} place={place} map={map} wide moments={moments} onPlace={goTo} onMap={openMap} onSight={onSight} />
      {/* inert: while they've stepped aside, the keyboard and screen readers skip them too */}
      <div className="island-side island-side-signs" inert={!map}>
        <div className="flex items-center gap-3">
          <IslandHello name={name} />
          <span className="flex shrink-0 gap-2">{buttons}</span>
        </div>
        <PlaceCard look="card" place="home" {...card} />
        <RecentSign sessions={dashboard.recentSessions} onLog={() => openStart()} />
      </div>
      <div className="island-side island-side-signs" inert={!map}>
        <WeekSign dashboard={dashboard} />
        <StreakSign dashboard={dashboard} />
        <WeightSign weight={weight} />
      </div>
      {map
        ? island && (
            <div className="island-chip island-found">
              {t('tracker.island.found', { found: island.found.length, total: island.found.length + island.toFind })}
              <AskButton onAsk={() => setAsked(true)} />
            </div>
          )
        : <PlaceCard look="panel" place={place} {...card} />}
      {asked && island && <HowItGrows island={island} place={null} onClose={() => setAsked(false)} />}
    </div>
  )
}
