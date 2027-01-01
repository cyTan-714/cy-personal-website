import { useTranslation } from 'react-i18next'
import { useIsDark } from '../../hooks/useIsDark'
import { pictureUrl } from '../../lib/island/map'
import { SPOT_NAMES, WALL, spotBox, spotRing, thingStyle, type RoomLayout } from '../../lib/rooms'
import type { RoomPart } from './RoomChanger'

// The room while you change it: tap the wall or a spot to choose for it. Rings on the floor say where things can stand.
export default function RoomSpots({ room, part, onPart }: { room: RoomLayout; part: RoomPart; onPart: (part: RoomPart) => void }) {
  const { t } = useTranslation()
  const night = useIsDark()
  return (
    <>
      <button
        type="button"
        aria-pressed={part === 'wall'}
        aria-label={`${t('community.roomParts.wall')}: ${t(`community.roomWalls.${room.wall}`)}`}
        onClick={() => onPart('wall')}
        className="room-paint"
        style={WALL}
      />
      {SPOT_NAMES.map((spot) => (
        <i key={spot} data-on={spot === part || undefined} className="build-ring" style={spotRing(spot)} />
      ))}
      {SPOT_NAMES.map((spot) => {
        const thing = room[spot]
        const style = thingStyle(spot, thing)
        return thing && style && <img key={spot} src={pictureUrl(`room-${thing}`, night)} alt="" draggable={false} style={style} />
      })}
      {SPOT_NAMES.map((spot) => {
        const thing = room[spot]
        return (
          <button
            key={spot}
            type="button"
            aria-pressed={spot === part}
            aria-label={`${t(`community.roomParts.${spot}`)}: ${thing ? t(`community.roomThings.${thing}`) : t('community.nothingHere')}`}
            onClick={() => onPart(spot)}
            className="build-plot room-spot"
            style={spotBox(spot)}
          >
            {!thing && <span aria-hidden="true">+</span>}
          </button>
        )
      })}
    </>
  )
}
