import { useTranslation } from 'react-i18next'
import { formatDay, placeName, type PlaceListItem } from '../../lib/tracker'
import KitRow from '../start/KitRow'

type Props = {
  places: PlaceListItem[]
  currentPlaceId?: number | null // the place of the session you're in, marked "Here now"
  startingPlaceId?: number | null // the place a session is starting at, while it loads
  onChoose: (place: PlaceListItem) => void
  onRate: (place: PlaceListItem) => void
}

// The place chooser's list: tap a place to pick it, or the button beside it to rate it
export default function PlaceList({ places, currentPlaceId, startingPlaceId, onChoose, onRate }: Props) {
  const { t } = useTranslation()
  const starting = startingPlaceId !== null && startingPlaceId !== undefined

  function details(place: PlaceListItem) {
    const average =
      place.averageStars !== null ? ` · ${t('tracker.places.average', { stars: place.averageStars, count: place.reviewCount })}` : ''
    return `${place.area} · ${t(`tracker.grading.${place.gradeSystem}`)}${average}`
  }

  function visit(place: PlaceListItem) {
    if (startingPlaceId === place.id) return t('tracker.log.starting')
    const lastVisit = place.lastVisitAt
      ? t('tracker.places.lastVisit', { date: formatDay(place.lastVisitAt) })
      : t('tracker.places.notVisited')
    const rating = place.myStars ? t('tracker.places.youRated', { stars: place.myStars }) : t('tracker.places.notRated')
    return `${lastVisit} · ${rating}`
  }

  return (
    <ul className="board-rows">
      {places.map((place) => {
        const here = currentPlaceId === place.id
        const badges = [here && t('tracker.places.hereNow'), place.isMine && t('tracker.places.addedByYou')].filter(Boolean)
        return (
          <KitRow
            key={place.id}
            title={placeName(place)}
            badge={badges.join(' · ') || undefined}
            line={details(place)}
            extra={visit(place)}
            icon="pin"
            main={here}
            disabled={starting}
            onClick={() => onChoose(place)}
            beside={
              <button
                type="button"
                aria-label={place.myStars ? t('tracker.places.editReviewOf', { name: placeName(place) }) : t('tracker.places.rateName', { name: placeName(place) })}
                onClick={() => onRate(place)}
                className="clay-button"
              >
                {place.myStars ? t('tracker.places.editReview') : t('tracker.places.rate')}
              </button>
            }
          />
        )
      })}
    </ul>
  )
}
