import type { ReactNode } from 'react'
import { useOutletContext } from 'react-router'
import { useIslandPlace } from '../../hooks/useIslandPlace'
import { before, isFirst } from '../../lib/island/moments'
import type { PendingSession } from '../../lib/pendingSession'
import type { Dashboard, WeightOverview, WorkoutListItem } from '../../lib/tracker'
import type { TrackerOutlet } from '../../lib/trackerRoutes'
import IslandHello from './IslandHello'
import IslandSigns from './IslandSigns'
import IslandView from './IslandView'
import PlaceCard from './PlaceCard'
import WeekLine from './WeekLine'

type Props = {
  tablet: boolean // from 640px: the whole island on top, a wider board, and the signs in two columns
  dashboard: Dashboard
  weight: WeightOverview
  name: string
  pending: PendingSession | null
  upNext: WorkoutListItem | null
  welcome: ReactNode // a new member's first steps, before the signs, which are still empty then
  buttons: ReactNode // the coach's note and the accent colour
}

// The top of Home on phones (Parts 135 and 136) and tablets (Part 138): the island with a card for the place it
// shows, the wooden signs with your numbers, then your week in a sentence. Computers have IslandDesk.
export default function IslandColumn({ tablet, dashboard, weight, name, pending, upNext, welcome, buttons }: Props) {
  const { openStart } = useOutletContext<TrackerOutlet>()
  const { place, map, moments, onSight, goTo, openMap } = useIslandPlace(dashboard, tablet)
  const { island } = dashboard

  return (
    // isolate: the card's legs lie behind it, but not behind the page
    <div className="sign-wood isolate" data-first={isFirst(dashboard) && !pending ? '' : undefined}>
      <IslandView
        dashboard={dashboard}
        place={place}
        map={map}
        wide={tablet}
        moments={moments}
        onPlace={goTo}
        onMap={openMap}
        onSight={onSight}
      >
        <IslandHello name={name} />
        {tablet && <span className="island-tools">{buttons}</span>}
      </IslandView>
      <PlaceCard
        look={tablet ? 'board' : 'card'}
        island={island && before(island, moments.waiting)}
        place={map ? null : place}
        week={dashboard.thisWeek}
        pending={pending}
        upNext={upNext}
        onLog={openStart}
      />
      {welcome && <div className="mb-4">{welcome}</div>}
      <IslandSigns dashboard={dashboard} weight={weight} onLog={() => openStart()} />
      <div className="mt-4 flex items-start justify-between gap-4 px-1">
        <WeekLine dashboard={dashboard} />
        {!tablet && <span className="flex shrink-0 gap-2">{buttons}</span>}
      </div>
    </div>
  )
}
