import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import BackLink from '../components/BackLink'
import PageHeader from '../components/PageHeader'
import { accentButton } from '../components/buttonStyles'
import { fieldInput, formError } from '../components/formStyles'
import { plainTile } from '../components/layoutStyles'
import PlaceDialog from '../components/tracker/PlaceDialog'
import PlaceList from '../components/tracker/PlaceList'
import ReviewDialog from '../components/tracker/ReviewDialog'
import { usePageMeta } from '../hooks/usePageMeta'
import { getPlaces, placeName, type PlaceListItem } from '../lib/tracker'

// The bouldering places: rate them, add one, and change the ones you added
export default function Places() {
  const { t } = useTranslation()
  usePageMeta({ title: t('tracker.places.title') })
  const [places, setPlaces] = useState<PlaceListItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<PlaceListItem | null>(null)
  const [rating, setRating] = useState<PlaceListItem | null>(null)

  useEffect(() => {
    let cancelled = false
    getPlaces()
      .then((list) => {
        if (!cancelled) setPlaces(list)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [])

  // After adding, changing or rating a place, the list comes again from the API, so the order,
  // the averages and your ratings are all right
  function reload() {
    getPlaces()
      .then(setPlaces)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)))
  }

  const search = query.trim().toLowerCase()
  const matches = (places ?? []).filter((place) => `${placeName(place)} ${place.area}`.toLowerCase().includes(search))

  return (
    <div className="space-y-8">
      <meta name="robots" content="noindex" />
      <BackLink to="/dashboard/more">{t('tracker.tabs.more')}</BackLink>
      <PageHeader title={t('tracker.places.title')} intro={t('tracker.places.intro')}>
        <button type="button" onClick={() => setAdding(true)} className={accentButton}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M5 12h14" />
            <path d="M12 5v14" />
          </svg>
          {t('tracker.places.add')}
        </button>
      </PageHeader>

      {error && (
        <p role="alert" className={formError}>
          {error}
        </p>
      )}

      {!places && !error && (
        <div aria-live="polite" className="text-slate-500 dark:text-slate-400">
          <p>{t('tracker.places.loading')}</p>
          <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
        </div>
      )}

      {places && (
        <div className="max-w-2xl space-y-3">
          <label htmlFor="places-search" className="sr-only">
            {t('tracker.places.search')}
          </label>
          <input
            id="places-search"
            type="search"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('tracker.places.searchPlaceholder')}
            className={fieldInput}
          />
          <div className={`${plainTile} px-5 py-1`}>
            {matches.length > 0 ? (
              <PlaceList places={matches} onRate={setRating} onEdit={setEditing} showLinks />
            ) : (
              <p className="py-4 text-sm text-slate-500 dark:text-slate-400">{t('tracker.places.noMatch', { name: query.trim() })}</p>
            )}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t('tracker.places.publicNote')}</p>
        </div>
      )}

      {(adding || editing) && (
        <PlaceDialog
          place={editing ?? undefined}
          initialName={matches.length === 0 ? query.trim() : ''}
          onSaved={() => {
            setAdding(false)
            setEditing(null)
            reload()
          }}
          onExisting={() => {
            setAdding(false)
            setError(t('tracker.places.alreadyThere'))
          }}
          onClose={() => {
            setAdding(false)
            setEditing(null)
          }}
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
    </div>
  )
}
