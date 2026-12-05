import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { formatDay, placeName, type PlaceListItem } from '../../lib/tracker'
import { rowIconButton } from '../buttonStyles'

type Props = {
  places: PlaceListItem[]
  currentPlaceId?: number | null // the place of the session you're in, marked "Here now"
  startingPlaceId?: number | null // the place a session is starting at, while it loads
  onChoose?: (place: PlaceListItem) => void // tapping a place picks it (in the place chooser)
  onRate: (place: PlaceListItem) => void
  onEdit?: (place: PlaceListItem) => void // places you added can be changed (on the places page)
  showLinks?: boolean // the place's page, website and directions under each place
}

const badge = 'rounded-full border px-2 py-0.5 text-xs font-semibold'
const hereBadge = `${badge} border-accent-700/40 text-accent-700 dark:border-accent-400/40 dark:text-accent-400`
const ownBadge = `${badge} border-slate-300 text-slate-500 dark:border-slate-700 dark:text-slate-400`

const rateButton =
  'inline-flex min-h-11 shrink-0 items-center rounded-xl border border-slate-200 px-3.5 text-sm font-medium text-slate-900 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:text-white dark:hover:border-slate-700 dark:hover:bg-slate-800'

const smallLink = 'inline-flex min-h-8 items-center text-sm font-medium text-accent-700 hover:underline dark:text-accent-400'

// Bouldering places, one per row: name and branch, area and grading, your last visit and your
// rating, with a button to rate the place. The place chooser and the places page share it.
export default function PlaceList({ places, currentPlaceId, startingPlaceId, onChoose, onRate, onEdit, showLinks }: Props) {
  const { t } = useTranslation()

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
    <ul className="divide-y divide-slate-200 dark:divide-slate-800">
      {places.map((place) => {
        const info = (
          <>
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-medium text-slate-900 dark:text-white">{placeName(place)}</span>
              {currentPlaceId === place.id && <span className={hereBadge}>{t('tracker.places.hereNow')}</span>}
              {place.isMine && <span className={ownBadge}>{t('tracker.places.addedByYou')}</span>}
            </span>
            <span className="mt-0.5 block text-sm text-slate-500 dark:text-slate-400">{details(place)}</span>
            <span className="block text-xs text-slate-500 dark:text-slate-400">{visit(place)}</span>
          </>
        )
        return (
          <li key={place.id} className="flex items-center gap-2 py-2">
            <div className="min-w-0 flex-1">
              {onChoose ? (
                <button
                  type="button"
                  disabled={startingPlaceId !== null && startingPlaceId !== undefined}
                  onClick={() => onChoose(place)}
                  className="block w-full rounded-lg py-1 text-left disabled:cursor-wait"
                >
                  {info}
                </button>
              ) : (
                <div className="py-1">{info}</div>
              )}
              {showLinks && (
                <span className="flex flex-wrap gap-x-4">
                  <Link to={`/places/${place.slug}`} aria-label={t('tracker.places.pageOf', { name: placeName(place) })} className={smallLink}>
                    {t('tracker.places.page')}
                  </Link>
                  {place.website && (
                    <a href={place.website} target="_blank" rel="noopener noreferrer" className={smallLink}>
                      {t('tracker.places.website')}
                      <span className="sr-only"> {t('tracker.places.newTab')}</span>
                    </a>
                  )}
                  {place.mapUrl && (
                    <a href={place.mapUrl} target="_blank" rel="noopener noreferrer" className={smallLink}>
                      {t('tracker.places.directions')}
                      <span className="sr-only"> {t('tracker.places.newTab')}</span>
                    </a>
                  )}
                </span>
              )}
            </div>
            <button
              type="button"
              aria-label={place.myStars ? t('tracker.places.editReviewOf', { name: placeName(place) }) : t('tracker.places.rateName', { name: placeName(place) })}
              onClick={() => onRate(place)}
              className={rateButton}
            >
              {place.myStars ? t('tracker.places.editReview') : t('tracker.places.rate')}
            </button>
            {onEdit && place.isMine && (
              <button
                type="button"
                aria-label={t('tracker.places.editName', { name: placeName(place) })}
                onClick={() => onEdit(place)}
                className={rowIconButton}
              >
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
              </button>
            )}
          </li>
        )
      })}
    </ul>
  )
}
