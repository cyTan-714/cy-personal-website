import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsDark } from '../../hooks/useIsDark'
import { pictureUrl } from '../../lib/island/map'
import { SPOT_NAMES, thingStyle, type RoomThing, type VisitedRoom } from '../../lib/rooms'

// What stands in the room. Everything does something when you tap it, just for fun: the lamp and the radio go on and off,
// and the rest gets a push.
export default function RoomThings({ place, room, cheer }: VisitedRoom & { cheer: boolean }) {
  return SPOT_NAMES.map((spot) => {
    const thing = room[spot]
    const style = thingStyle(place, spot, thing)
    return thing && style && <Thing key={`${spot}-${thing}`} thing={thing} style={style} cheer={cheer} />
  })
}

const SWITCHES: RoomThing[] = ['lamp', 'radio']

function Thing({ thing, style, cheer }: { thing: RoomThing; style: { left: string; top: string; width: string }; cheer: boolean }) {
  const { t } = useTranslation()
  const night = useIsDark()
  const [taps, setTaps] = useState(0)
  const isSwitch = SWITCHES.includes(thing)
  const on = taps % 2 === (thing === 'lamp' ? 0 : 1) // the lamp is on when you come in
  const rings = thing === 'bell' && cheer // you gave kudos
  return (
    <button
      type="button"
      aria-label={t(`community.roomThings.${thing}`)}
      aria-pressed={isSwitch ? on : undefined}
      data-thing={thing}
      onClick={() => setTaps((count) => count + 1)}
      className="room-thing"
      style={style}
    >
      {/* a new key starts its little move again */}
      <img
        key={`${taps}-${rings}`}
        src={pictureUrl(`room-${thing}`, night)}
        alt=""
        draggable={false}
        data-play={(isSwitch ? on && thing === 'radio' : taps > 0 || rings) || undefined}
      />
      {thing === 'radio' && on && (
        <span aria-hidden="true">
          <i>♪</i>
          <i>♫</i>
        </span>
      )}
    </button>
  )
}
