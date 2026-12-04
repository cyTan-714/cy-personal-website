import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getPlaces, placeName, toListItem, type PlaceDetail, type PlaceListItem } from '../../lib/tracker'
import Dialog from '../Dialog'
import { fieldInput, formError } from '../formStyles'
import PlaceDialog from './PlaceDialog'
import PlaceList from './PlaceList'
import ReviewDialog from './ReviewDialog'

type Props = {
  title: string
  initialPlaces?: PlaceListItem[] // already loaded by the page; otherwise the chooser loads them
  currentPlaceId?: number | null
  startingPlaceId?: number | null
  error?: string | null // why starting at the chosen place didn't work, shown here because the dialog covers the page
  onPick: (place: PlaceListItem) => void
  onClose: () => void
}

// Picks the place of a bouldering session: search, tap a place, or add one that isn't there
// yet. Each place can be rated from here too.
export default function PlaceChooser({ title, initialPlaces, currentPlaceId, startingPlaceId, error, onPick, onClose }: Props) {
  const { t } = useTranslation()
  const [places, setPlaces] = useState<PlaceListItem[] | null>(initialPlaces ?? null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const [rating, setRating] = useState<PlaceListItem | null>(null)

  useEffect(() => {
    if (initialPlaces) return
    let cancelled = false
    getPlaces()
      .then((list) => {
        if (!cancelled) setPlaces(list)
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [initialPlaces])

  const typed = query.trim()
  const search = typed.toLowerCase()
  const matches = (places ?? []).filter((place) =>
    `${placeName(place)} ${place.area}`.toLowerCase().includes(search),
  )

  // Fetches the list again after a review, so the averages are right
  function reload() {
    getPlaces()
      .then(setPlaces)
      .catch((err: unknown) => setLoadError(err instanceof Error ? err.message : String(err)))
  }

  function handleAdded(detail: PlaceDetail) {
    const place = toListItem(detail)
    setPlaces((current) => [place, ...(current ?? [])])
    setAdding(false)
    onPick(place)
  }

  // It was in the list after all (the same name and branch), so that's the one
  function handleExisting(placeId: number) {
    setAdding(false)
    const existing = places?.find((place) => place.id === placeId)
    if (existing) onPick(existing)
  }

  return (
    <Dialog title={title} onClose={onClose}>
      <div className="sticky -top-4 z-10 -mx-5 -mt-4 bg-white px-5 pt-4 pb-3 dark:bg-slate-900">
        <label htmlFor="place-search" className="sr-only">
          {t('tracker.places.search')}
        </label>
        <input
          id="place-search"
          type="search"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('tracker.places.searchPlaceholder')}
          className={fieldInput}
        />
      </div>

      {(error || loadError) && (
        <p role="alert" className={`mb-2 ${formError}`}>
          {error ?? loadError}
        </p>
      )}

      {!places && !loadError && (
        <p aria-live="polite" className="py-4 text-sm text-slate-500 dark:text-slate-400">
          {t('tracker.places.loading')} {t('auth.wakeNote')}
        </p>
      )}

      {places && (
        <PlaceList
          places={matches}
          currentPlaceId={currentPlaceId}
          startingPlaceId={startingPlaceId}
          onChoose={onPick}
          onRate={setRating}
        />
      )}

      {places && matches.length === 0 && (
        <div className="py-4">
          <p className="font-medium text-slate-900 dark:text-white">{t('tracker.places.noMatch', { name: typed })}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t('tracker.places.addOnce')}</p>
        </div>
      )}

      {places && (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="mt-2 flex min-h-12 w-full items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 text-left text-sm font-semibold text-accent-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-accent-400 dark:hover:bg-slate-800"
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M5 12h14" />
            <path d="M12 5v14" />
          </svg>
          {typed && matches.length === 0 ? t('tracker.places.addNamed', { name: typed }) : t('tracker.places.add')}
        </button>
      )}

      <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">{t('tracker.places.publicNote')}</p>

      {adding && (
        <PlaceDialog
          initialName={matches.length === 0 ? typed : ''}
          onSaved={handleAdded}
          onExisting={handleExisting}
          onClose={() => setAdding(false)}
        />
      )}
      {rating && (
        <ReviewDialog
          place={rating}
          onSaved={() => {
            setRating(null)
            reload()
          }}
          onClose={() => setRating(null)}
        />
      )}
    </Dialog>
  )
}
