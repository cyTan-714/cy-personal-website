import { useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { deleteReview, getPlace, placeName, saveReview } from '../../lib/tracker'
import Dialog from '../Dialog'
import { accentButton, secondaryButton } from '../buttonStyles'
import { fieldLabel, formError, textInput } from '../formStyles'

type Props = {
  place: { id: number; slug: string; name: string; branch: string | null; area: string; myStars: number | null }
  existing?: { stars: number; text: string | null } // your review, when the page has it already (a place's page), so it needn't load again
  startStars?: number // a new review's stars to start on: the star you tapped to open it
  onSaved: (stars: number | null) => void // your new rating, or null once you've deleted the review
  board?: boolean // a wooden board, on the painted pages and over another board
  onClose: () => void
}

const STARS = [1, 2, 3, 4, 5]
const MAX_TEXT = 500

// What each rating means, from "Tap a star to rate" (none yet) to "Love it" (5 stars)
const STAR_WORDS = [
  'tracker.review.words.0',
  'tracker.review.words.1',
  'tracker.review.words.2',
  'tracker.review.words.3',
  'tracker.review.words.4',
  'tracker.review.words.5',
] as const

// Your review of a place: 1 to 5 stars and a few words. One per place, so if you've rated it
// before, your review loads to change or delete.
export default function ReviewDialog({ place, existing, startStars, onSaved, board, onClose }: Props) {
  const { t } = useTranslation()
  const textId = useId()
  const hasReview = place.myStars !== null
  const [stars, setStars] = useState(existing?.stars ?? place.myStars ?? startStars ?? 0)
  const [text, setText] = useState(existing?.text ?? '')
  const [loading, setLoading] = useState(hasReview && !existing)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  // Your review's text isn't in the place list, so it comes from the place's own page, unless you
  // opened this from that page
  useEffect(() => {
    if (!hasReview || existing) return
    let cancelled = false
    getPlace(place.slug)
      .then((detail) => {
        if (cancelled) return
        const mine = detail.reviews.find((review) => review.isMine)
        if (mine) {
          setStars(mine.stars)
          setText(mine.text ?? '')
        }
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : String(err))
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [hasReview, existing, place.slug])

  async function post() {
    setError(null)
    setSaving(true)
    try {
      const review = await saveReview(place.id, { stars, text: text.trim() || null })
      onSaved(review.stars)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setSaving(false)
    }
  }

  async function remove() {
    setError(null)
    setSaving(true)
    try {
      await deleteReview(place.id)
      onSaved(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setSaving(false)
    }
  }

  return (
    <Dialog
      board={board}
      sheet={board}
      title={t('tracker.review.title')}
      onClose={onClose}
      footer={
        <button type="button" disabled={stars === 0 || saving || loading} onClick={post} className={`${accentButton} w-full`}>
          {saving ? t('tracker.review.saving') : hasReview ? t('tracker.review.save') : t('tracker.review.post')}
        </button>
      }
    >
      <p className="font-display text-xl font-semibold text-slate-900 dark:text-white">{placeName(place)}</p>
      <p className="text-sm text-slate-500 dark:text-slate-400">{place.area}</p>

      <div className="mt-5">
        <p id={`${textId}-stars`} className={fieldLabel}>
          {t('tracker.review.yourRating')}
        </p>
        <div role="group" aria-labelledby={`${textId}-stars`} className="mt-1.5 flex gap-1">
          {STARS.map((value) => {
            const filled = value <= stars
            return (
              <button
                key={value}
                type="button"
                aria-pressed={value === stars}
                aria-label={t('tracker.review.stars', { count: value })}
                disabled={loading}
                onClick={() => setStars(value)}
                className="inline-flex size-12 items-center justify-center rounded-xl transition hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800"
              >
                <svg
                  aria-hidden="true"
                  width="32"
                  height="32"
                  viewBox="0 0 24 24"
                  fill={filled ? 'currentColor' : 'none'}
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                  className={filled ? 'text-amber-400' : 'text-slate-300 dark:text-slate-600'}
                >
                  <path d="M12 2.8l2.84 5.75 6.35.92-4.6 4.48 1.09 6.32L12 17.29l-5.68 2.98 1.09-6.32-4.6-4.48 6.35-.92z" />
                </svg>
              </button>
            )
          })}
        </div>
        <p aria-live="polite" className="mt-1 text-sm font-medium text-slate-900 dark:text-white">
          {t(STAR_WORDS[stars] ?? STAR_WORDS[0])}
        </p>
      </div>

      <div className="mt-5">
        <label htmlFor={textId} className={fieldLabel}>
          {t('tracker.review.text')}{' '}
          <span className="font-normal text-slate-500 dark:text-slate-400">{t('tracker.log.optional')}</span>
        </label>
        <textarea
          id={textId}
          rows={4}
          maxLength={MAX_TEXT}
          disabled={loading}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t('tracker.review.textPlaceholder')}
          aria-describedby={`${textId}-count`}
          className={textInput}
        />
        <p id={`${textId}-count`} className="mt-1 text-right text-xs text-slate-500 tabular-nums dark:text-slate-400">
          {t('tracker.review.count', { used: text.length, max: MAX_TEXT })}
        </p>
      </div>

      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{t('tracker.review.publicNote')}</p>
      {loading && (
        <p aria-live="polite" className="mt-3 text-sm text-slate-500 dark:text-slate-400">
          {t('tracker.review.loading')}
        </p>
      )}
      {error && (
        <p role="alert" className={`mt-3 ${formError}`}>
          {error}
        </p>
      )}

      {hasReview && !loading && (
        <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
          {confirmDelete ? (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm text-slate-900 dark:text-white">{t('tracker.review.deleteConfirm')}</span>
              <button type="button" disabled={saving} onClick={remove} className={secondaryButton}>
                {t('tracker.review.deleteYes')}
              </button>
              <button type="button" autoFocus onClick={() => setConfirmDelete(false)} className={secondaryButton}>
                {t('tracker.review.deleteNo')}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex min-h-11 items-center text-sm font-medium text-red-700 hover:underline dark:text-red-400"
            >
              {t('tracker.review.delete')}
            </button>
          )}
        </div>
      )}
    </Dialog>
  )
}
