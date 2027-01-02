import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Scene from '../components/scene/Scene'
import ScenePip from '../components/scene/ScenePip'
import PlaceBoards from '../components/tracker/PlaceBoards'
import PlaceDialog from '../components/tracker/PlaceDialog'
import ReviewDialog from '../components/tracker/ReviewDialog'
import { usePageMeta } from '../hooks/usePageMeta'
import { getPlaces, placeName, type PlaceListItem } from '../lib/tracker'

// The bouldering places: rate them, add one, and change the ones you added. The page is Pip's climbing wall (Part 150), with
// a board for each place, and the wall gets longer with the list.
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
    <>
      <Scene look="climb" title={t('tracker.places.title')}>
        <button type="button" onClick={() => setAdding(true)} className="scene-add">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
            <path d="M5 12h14M12 5v14" />
          </svg>
          <span>{t('tracker.places.add')}</span>
        </button>
        {/* Computers: the wall itself, over the trees beside it, because its rows of holes repeat and the trees don't */}
        <div aria-hidden="true" className="climb-wall">
          <i />
          <i />
        </div>

        <div className="climb-face">
          {error && (
            <p role="alert" className="scene-note scene-problem">
              {error}
            </p>
          )}
          {!places && !error && (
            <div aria-live="polite" className="scene-note">
              <p>{t('tracker.places.loading')}</p>
              <p>{t('auth.wakeNote')}</p>
            </div>
          )}
          {places && (
            <>
              <div className="wood-board climb-search">
                <label htmlFor="places-search" className="sr-only">
                  {t('tracker.places.search')}
                </label>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                  <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M20 20l-4-4" />
                </svg>
                <input
                  id="places-search"
                  type="search"
                  autoComplete="off"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t('tracker.places.searchPlaceholder')}
                />
              </div>
              {matches.length > 0 ? (
                <PlaceBoards places={matches} onRate={setRating} onEdit={setEditing} />
              ) : (
                <p role="status" className="scene-note">
                  {query.trim() ? t('tracker.places.noMatch', { name: query.trim() }) : t('tracker.places.empty')}
                </p>
              )}
              <p className="scene-note climb-public">{t('tracker.places.publicNote')}</p>
            </>
          )}
        </div>
        <ScenePip move="climb" className="climb-pip" />
      </Scene>

      {(adding || editing) && (
        <PlaceDialog
          board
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
          board
          place={rating}
          onSaved={() => {
            setRating(null)
            reload()
          }}
          onClose={() => setRating(null)}
        />
      )}
    </>
  )
}
