import { useState, type ReactNode } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { useLocation, useOutletContext, useSearchParams } from 'react-router'
import { useIslandMoments } from '../../hooks/useIslandMoments'
import { PLACES } from '../../lib/island/map'
import { before, isBack } from '../../lib/island/moments'
import type { PendingSession } from '../../lib/pendingSession'
import { formatDate, type Dashboard, type IslandPlace, type WeightOverview, type WorkoutListItem } from '../../lib/tracker'
import type { TrackerOutlet } from '../../lib/trackerRoutes'
import { weekLine } from '../../lib/weekLine'
import IslandView from './IslandView'
import PhoneSigns from './PhoneSigns'
import PlaceCard from './PlaceCard'

type Props = {
  dashboard: Dashboard
  weight: WeightOverview
  name: string
  pending: PendingSession | null
  upNext: WorkoutListItem | null
  welcome: ReactNode // a new member's first steps, before the signs, which are still empty then
  buttons: ReactNode // the coach's note and the accent colour, beside your week
}

// The name is its own component, so i18next never reads what a member typed as part of the sentence
const Name = ({ name }: { name: string }) => <b>{name}</b>

// The top of Home on phones (Parts 135 and 136): the island with a card for the place it shows, the wooden signs
// with your numbers, then your week in a sentence.
// The place is in the address (?place=gym), so coming back from a workout shows the same one, and tapping
// the Home tab goes back to Pip's Home.
export default function PhoneIsland({ dashboard, weight, name, pending, upNext, welcome, buttons }: Props) {
  const { t } = useTranslation()
  const { openStart } = useOutletContext<TrackerOutlet>()
  const [searchParams, setSearchParams] = useSearchParams()
  const asked = searchParams.get('place')
  const place = PLACES.find((one) => one === asked) ?? 'home'
  // The map belongs to the visit it was opened on, like the start sheet (TrackerLayout): choosing a place
  // or tapping the Home tab closes it
  const { key } = useLocation()
  const [mapFor, setMapFor] = useState<string | null>(null)
  const [inSight, setInSight] = useState(false)
  const moments = useIslandMoments({ dashboard, place, inSight, onGo })
  const { waiting, playing } = moments
  // Three or more things at once are shown on the whole island
  const map = playing ? playing.place === null : mapFor === key
  const { island } = dashboard

  const hello = island?.places.every((one) => one.sessions === 0)
    ? t('tracker.island.pip.first')
    : isBack(dashboard)
      ? t('tracker.island.pip.back')
      : t('tracker.island.pip.hello')

  function onGo(next: IslandPlace) {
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

  // You go somewhere yourself, so whatever Pip was showing is over
  function goTo(next: IslandPlace) {
    moments.stop()
    onGo(next)
  }

  function openMap(on: boolean) {
    moments.stop()
    setMapFor(on ? key : null)
  }

  return (
    // isolate: the card's legs lie behind it, but not behind the page
    <div className="sign-wood isolate">
      <IslandView
        island={island}
        place={place}
        map={map}
        waiting={waiting}
        playing={playing}
        hello={moments.expecting ? null : hello}
        onPlace={goTo}
        onMap={openMap}
        onSkip={moments.skip}
        onSight={setInSight}
      >
        <h1 className="island-hello sign-frame">
          <Trans i18nKey="tracker.island.hello" components={{ name: <Name name={name} /> }} />
        </h1>
      </IslandView>
      <PlaceCard island={island && before(island, waiting)} place={map ? null : place} week={dashboard.thisWeek} pending={pending} upNext={upNext} onLog={openStart} />
      {welcome && <div className="mb-4">{welcome}</div>}
      <PhoneSigns dashboard={dashboard} weight={weight} onLog={() => openStart()} />
      <div className="mt-4 flex items-start justify-between gap-4 px-1">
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
