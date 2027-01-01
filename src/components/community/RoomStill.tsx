import { useTranslation } from 'react-i18next'
import { useIsDark } from '../../hooks/useIsDark'
import { pictureUrl } from '../../lib/island/map'
import { sceneMoves } from '../../lib/pip/sceneMoves'
import { TRAINED_ICON } from '../../lib/sportIcons'
import { plateAt, SPOT_NAMES, STILL, thingStyle, WALL, wallPicture, type RoomLayout } from '../../lib/rooms'
import LineIcon from '../tracker/LineIcon'

// A made-up gym, not the standard one: so you see that you can change it
const GYM: RoomLayout = { wall: 'sky', left: 'punchBag', front: 'trophy', right: 'radio' }

// The inside of a gym as a still picture, for the pop-up that tells about it. Screen readers skip it: the words beside it
// say the same.
export default function RoomStill({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  const night = useIsDark()
  const pictures = [
    { name: wallPicture(GYM.wall), style: WALL },
    ...[0, 1, 2].map((index) => ({ name: plateAt(index).picture, style: plateAt(index).style })),
    { name: 'room-notes', style: STILL.easel },
    ...SPOT_NAMES.map((spot) => ({ name: `room-${GYM[spot]}`, style: thingStyle(spot, GYM[spot]) })),
  ]
  return (
    <div aria-hidden="true" className={`room-still ${className}`}>
      <img src={pictureUrl('room-gym', night)} alt="" draggable={false} />
      <b style={STILL.sign}>{t('community.things.gym')}</b>
      {pictures.map(({ name, style }) => name && style && <img key={name} src={pictureUrl(name, night)} alt="" draggable={false} style={style} />)}
      <span style={STILL.board}>
        <LineIcon path={TRAINED_ICON} size={40} />
      </span>
      <img src={sceneMoves.lift.still} alt="" draggable={false} style={STILL.pip} />
    </div>
  )
}
