import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { formatDay, placeName, type PlaceListItem } from '../../lib/tracker'

type Props = {
  places: PlaceListItem[]
  onRate: (place: PlaceListItem) => void
  onEdit: (place: PlaceListItem) => void // only for the places you added
}

// The climbing holds beside the names on computers: four shapes, and the wall's own colours
const HOLDS = [
  'M8 26C6 12 20 4 32 8s18 14 14 26-18 14-27 11S9 36 8 26',
  'M6 30C8 16 16 6 28 7s20 8 20 20-10 20-22 19S4 40 6 30',
  'M10 18C16 6 34 4 43 14s4 24-6 31-24 3-29-6 0-15 2-21',
  'M7 22C12 8 26 5 38 10s13 20 7 29-21 10-31 5S4 32 7 22',
]
const COLOURS = ['#ff7a2b', '#39a9ea', '#47c25a', '#8b5cf6', '#f2609c', '#f5b51e']

// The bouldering places as boards on Pip's climbing wall (Part 150), one board for each: what it's called, where it is, what
// people think of it, its links, and your own stars. PlaceList has the same places as plain rows, for the place chooser.
export default function PlaceBoards({ places, onRate, onEdit }: Props) {
  const { t } = useTranslation()

  return (
    <ul className="climb-boards">
      {places.map((place, index) => {
        const name = placeName(place)
        return (
          <li key={place.id} className="wood-board climb-board">
            <svg aria-hidden="true" viewBox="0 0 54 54" className="climb-hold">
              <path d={HOLDS[index % HOLDS.length]} fill={COLOURS[index % COLOURS.length]} />
              <path d="M15 21c2-6 7-9 13-9" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="3.4" strokeLinecap="round" />
              <circle cx="27" cy="27" r="5" fill="rgb(40 20 10 / 0.6)" />
            </svg>
            <div className="climb-words">
              <h2>{place.name}</h2>
              {place.isMine && (
                <button type="button" aria-label={t('tracker.places.editName', { name })} onClick={() => onEdit(place)} className="climb-mine">
                  {t('tracker.places.addedByYou')}
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                  </svg>
                </button>
              )}
              <p>
                {place.branch && `${place.branch} · `}
                {place.area}
              </p>
              <p>
                {place.averageStars !== null && (
                  <>
                    <span className="sr-only">{t('tracker.places.average', { stars: place.averageStars, count: place.reviewCount })}</span>
                    <span aria-hidden="true">
                      <b>★ {place.averageStars}</b> ({place.reviewCount})
                    </span>
                    {' · '}
                  </>
                )}
                {t(`tracker.grading.${place.gradeSystem}`)}
                {' · '}
                {place.lastVisitAt ? (
                  <>
                    <span className="sr-only">{t('tracker.places.lastVisit', { date: formatDay(place.lastVisitAt) })}</span>
                    <span aria-hidden="true">{formatDay(place.lastVisitAt)}</span>
                  </>
                ) : (
                  t('tracker.places.notVisited')
                )}
              </p>
              <div className="climb-links">
                <Link to={`/places/${place.slug}`} aria-label={t('tracker.places.pageOf', { name })}>
                  {t('tracker.places.page')}
                </Link>
                {place.website && (
                  <a href={place.website} target="_blank" rel="noopener noreferrer">
                    {t('tracker.places.website')}
                    <span className="sr-only"> {t('tracker.places.newTab')}</span>
                  </a>
                )}
                {place.mapUrl && (
                  <a href={place.mapUrl} target="_blank" rel="noopener noreferrer">
                    {t('tracker.places.directions')}
                    <span className="sr-only"> {t('tracker.places.newTab')}</span>
                  </a>
                )}
              </div>
            </div>
            <button
              type="button"
              aria-label={place.myStars ? t('tracker.places.editReviewOf', { name }) : t('tracker.places.rateName', { name })}
              onClick={() => onRate(place)}
              className={place.myStars ? 'clay-button' : 'clay-button clay-orange'}
            >
              {place.myStars ? t('tracker.places.yourStars', { stars: place.myStars }) : t('tracker.places.rate')}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
