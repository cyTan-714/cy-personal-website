import { useIsDark } from '../../hooks/useIsDark'
import { pictureUrl } from '../../lib/island/map'
import { sceneMoves } from '../../lib/pip/sceneMoves'
import { TRAINED_ICON } from '../../lib/sportIcons'
import { housePicture, INSIDE_PLACES, insideName, insideOf, plateAt, SPOT_NAMES, STILL, thingStyle, wallPicture, type InsidePlace, type RoomLayout } from '../../lib/rooms'
import LineIcon from '../tracker/LineIcon'
import TypeGlyph from '../tracker/TypeGlyph'

// A made-up pool house, not the standard one: so you see that you can change it
const PLACE: InsidePlace = 'pool'
const ROOM: RoomLayout = { wall: 'butter', left: 'parasol', front: 'beachBall', right: 'sunLounger' }

// The inside of a place as a still picture, for the pop-up that tells about them, with a mark for each place that opens up.
// Screen readers skip it: the words beside it say the same.
export default function RoomStill({ className = '' }: { className?: string }) {
  const night = useIsDark()
  const { wall, easel, pip } = insideOf(PLACE)
  const pictures = [
    { name: wallPicture(PLACE, ROOM.wall), style: wall },
    ...[0, 1, 2].map((index) => ({ name: plateAt(PLACE, index).picture, style: plateAt(PLACE, index).style })),
    { name: 'room-notes', style: easel },
    ...SPOT_NAMES.map((spot) => ({ name: `room-${ROOM[spot]}`, style: thingStyle(PLACE, spot, ROOM[spot]) })),
  ]
  return (
    <div aria-hidden="true" className={className}>
      <div className="room-still">
        <img src={pictureUrl(housePicture(PLACE), night)} alt="" draggable={false} />
        <b style={STILL.sign}>{insideName(PLACE)}</b>
        {pictures.map(({ name, style }) => name && style && <img key={name} src={pictureUrl(name, night)} alt="" draggable={false} style={style} />)}
        <span style={STILL.board}>
          <LineIcon path={TRAINED_ICON} size={40} />
        </span>
        <img src={sceneMoves[pip.move].still} alt="" draggable={false} style={pip.style} />
      </div>
      <div className="mt-2.5 flex justify-center gap-1.5">
        {INSIDE_PLACES.map((place) => (
          <span key={place} className="flex size-8 items-center justify-center rounded-xl bg-white text-accent-700 shadow-sm dark:bg-slate-950 dark:text-accent-400">
            <TypeGlyph {...insideOf(place).kind} size={18} />
          </span>
        ))}
      </div>
    </div>
  )
}
