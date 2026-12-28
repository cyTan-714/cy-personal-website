import { useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { PLACES } from '../lib/island/map'
import type { Dashboard, IslandPlace } from '../lib/tracker'
import { useIslandMoments } from './useIslandMoments'

// Which place of the island Home shows, and what Pip is showing there. The place is in the address (?place=gym),
// so coming back from a workout shows the same one, and tapping the Home tab starts over: at Pip's Home on
// phones, with the whole island on wider screens (`wide`), where it's big enough to use.
export function useIslandPlace(dashboard: Dashboard, wide: boolean) {
  const [searchParams, setSearchParams] = useSearchParams()
  const asked = searchParams.get('place')
  const chosen = PLACES.find((one) => one === asked) ?? null
  const whole = wide && chosen === null
  const place = chosen ?? 'home'
  // On phones the map belongs to the visit it was opened on, like the start sheet (TrackerLayout): choosing a
  // place or tapping the Home tab closes it
  const { key } = useLocation()
  const [mapFor, setMapFor] = useState<string | null>(null)
  const [inSight, setInSight] = useState(false)
  const moments = useIslandMoments({ dashboard, place, whole, inSight, onGo })
  const { playing } = moments
  // Three or more things at once are shown on the whole island
  const map = playing ? playing.place === null : whole || mapFor === key

  // null: the whole island. Phones have no address for that, so there it stays where it is.
  function onGo(next: IslandPlace | null) {
    const to = next ?? (wide ? null : place)
    setSearchParams(
      (params) => {
        if (to === null || (to === 'home' && !wide)) params.delete('place')
        else params.set('place', to)
        return params
      },
      // replace: Back leaves Home, instead of walking back past every place you looked at
      { replace: true, preventScrollReset: true },
    )
  }

  return {
    place,
    map,
    moments,
    onSight: setInSight,
    // You go somewhere yourself, so whatever Pip was showing is over
    goTo(next: IslandPlace) {
      moments.stop()
      onGo(next)
    },
    openMap(on: boolean) {
      moments.stop()
      if (wide) onGo(null)
      else setMapFor(on ? key : null)
    },
  }
}
