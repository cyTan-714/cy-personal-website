import { useState, type ReactNode } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { useLocation, useOutletContext, useSearchParams } from 'react-router'
import { PLACES } from '../../lib/island/map'
import type { PendingSession } from '../../lib/pendingSession'
import { formatDate, type Dashboard, type IslandPlace, type WorkoutListItem } from '../../lib/tracker'
import type { TrackerOutlet } from '../../lib/trackerRoutes'
import { weekLine } from '../../lib/weekLine'
import IslandView from './IslandView'
import PlaceCard from './PlaceCard'

type Props = {
  dashboard: Dashboard
  name: string
  pending: PendingSession | null
  upNext: WorkoutListItem | null
  buttons: ReactNode // the coach's note and the accent colour, beside your week
}

// The name is its own component, so i18next never reads what a member typed as part of the sentence
const Name = ({ name }: { name: string }) => <b>{name}</b>

// The top of Home on phones (Part 135): the island with a card for the place it shows, then your week.
// The place is in the address (?place=gym), so coming back from a workout shows the same one, and tapping
// the Home tab goes back to Pip's Home.
export default function PhoneIsland({ dashboard, name, pending, upNext, buttons }: Props) {
  const { t } = useTranslation()
  const { openStart } = useOutletContext<TrackerOutlet>()
  const [searchParams, setSearchParams] = useSearchParams()
  const asked = searchParams.get('place')
  const place = PLACES.find((one) => one === asked) ?? 'home'
  // The map belongs to the visit it was opened on, like the start sheet (TrackerLayout): choosing a place
  // or tapping the Home tab closes it
  const { key } = useLocation()
  const [mapFor, setMapFor] = useState<string | null>(null)
  const map = mapFor === key

  function goTo(next: IslandPlace) {
    setSearchParams(
      (params) => {
        if (next === 'home') params.delete('place')
        else params.set('place', next)
        return params
      },
      // replace: Back leaves Home, instead of walking back past every place you looked at
      { replace: true, preventScrollReset: true },
    )
  }

  return (
    <div>
      <IslandView island={dashboard.island} place={place} map={map} onPlace={goTo} onMap={(on) => setMapFor(on ? key : null)}>
        <h1 className="island-chip island-hello">
          <Trans i18nKey="tracker.island.hello" components={{ name: <Name name={name} /> }} />
        </h1>
      </IslandView>
      <PlaceCard island={dashboard.island} place={map ? null : place} pending={pending} upNext={upNext} onLog={openStart} />
      <div className="mt-5 flex items-start justify-between gap-4 px-1">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-[0.08em] text-accent-700 uppercase dark:text-accent-400">
            {t('tracker.dashboard.weekEyebrow', { week: dashboard.thisWeek.week, weekday: formatDate(dashboard.today, { weekday: 'long' }) })}
          </p>
          <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-400">{weekLine(t, dashboard, 'home')}</p>
        </div>
        <span className="flex shrink-0 gap-2">{buttons}</span>
      </div>
    </div>
  )
}
