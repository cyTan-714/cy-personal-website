import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import BackLink from '../components/BackLink'
import PageHeader from '../components/PageHeader'
import SectionHeading from '../components/SectionHeading'
import { accentButton, secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import { tile } from '../components/layoutStyles'
import PlaceChooser from '../components/tracker/PlaceChooser'
import WorkoutChooser from '../components/tracker/WorkoutChooser'
import { usePageMeta } from '../hooks/usePageMeta'
import { useStartSession } from '../hooks/useStartSession'
import { clearPending, loadPending, resumePath } from '../lib/pendingSession'
import { formatDay, formatTime, getPlaces, getWorkouts, placeName, type PlaceListItem, type WorkoutListItem } from '../lib/tracker'

// After this long without an answer, the server is probably asleep, so the page says so
const SLOW_MS = 2500

// The start of every session: start one now and log as you go, or add one you've already
// done. A session that's still in progress comes first, to continue or discard.
export default function LogStart() {
  const { t } = useTranslation()
  usePageMeta({ title: t('tracker.logSession') })
  const [pending, setPending] = useState(() => loadPending())
  const [workouts, setWorkouts] = useState<WorkoutListItem[] | null>(null)
  const [places, setPlaces] = useState<PlaceListItem[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [slow, setSlow] = useState(false)
  const [choosing, setChoosing] = useState<'live' | 'past' | null>(null) // a workout, for the gym
  const [choosingPlace, setChoosingPlace] = useState<'live' | 'past' | null>(null) // a place, for bouldering
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const { start, startBouldering, startingId, startingPlaceId, error: startError } = useStartSession()

  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(() => setSlow(true), SLOW_MS)
    getWorkouts()
      .then((list) => {
        if (!cancelled) setWorkouts(list)
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => clearTimeout(timer))
    // The places come separately, so the gym can start even if they're slow
    getPlaces()
      .then((list) => {
        if (!cancelled) setPlaces(list)
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [])

  // Your three most recently done workouts, newest first (the times are UTC, so they sort as text)
  const recent = (workouts ?? [])
    .filter((workout) => workout.lastDoneAt !== null)
    .sort((a, b) => (b.lastDoneAt ?? '').localeCompare(a.lastDoneAt ?? ''))
    .slice(0, 3)
  const lastGym = recent[0]
  const canStart = workouts !== null && workouts.length > 0
  // The place you climbed at most recently, if any
  const lastPlace = (places ?? [])
    .filter((place) => place.lastVisitAt !== null)
    .sort((a, b) => (b.lastVisitAt ?? '').localeCompare(a.lastVisitAt ?? ''))[0]

  function discard() {
    clearPending()
    setPending(null)
    setConfirmDiscard(false)
  }

  function pendingStatus() {
    if (!pending) return ''
    if (pending.reviewing) return t('tracker.log.readyToSave')
    if (pending.mode === 'live' && pending.startedAt) return t('tracker.log.startedAt', { time: formatTime(pending.startedAt) })
    return t('tracker.log.beingAdded')
  }

  return (
    <div className="space-y-8">
      <meta name="robots" content="noindex" />
      <BackLink to="/dashboard">{t('nav.dashboard')}</BackLink>
      <PageHeader
        eyebrow={
          <p className="font-sans text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">
            {t('tracker.log.newSession')}
          </p>
        }
        title={t('tracker.log.startTitle')}
        intro={t('tracker.log.startIntro')}
      />

      {(loadError || startError) && (
        <p role="alert" className={formError}>
          {startError ?? loadError}
        </p>
      )}

      {pending ? (
        <section aria-labelledby="pending-title" className={`${tile} max-w-2xl p-6`}>
          <SectionHeading>{t('tracker.log.inProgress')}</SectionHeading>
          <p id="pending-title" className="mt-3 font-display text-xl font-semibold text-slate-900 dark:text-white">
            {pending.title}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">{pendingStatus()}</p>
          <p className="mt-3 text-sm">{t('tracker.log.keptOnDevice')}</p>
          {confirmDiscard ? (
            <div className="mt-5">
              <p className="text-sm text-slate-900 dark:text-white">{t('tracker.log.discardConfirm')}</p>
              <div className="mt-3 flex flex-wrap gap-3">
                <button type="button" onClick={discard} className={secondaryButton}>
                  {t('tracker.log.discardYes')}
                </button>
                <button type="button" autoFocus onClick={() => setConfirmDiscard(false)} className={accentButton}>
                  {t('tracker.log.discardNo')}
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to={resumePath(pending)} className={accentButton}>
                {t('tracker.log.continue')}
              </Link>
              <button type="button" onClick={() => setConfirmDiscard(true)} className={secondaryButton}>
                {t('tracker.log.discard')}
              </button>
            </div>
          )}
        </section>
      ) : (
        <div className="max-w-2xl space-y-4">
          {/* The free server sleeps when nobody's around; the first load wakes it up */}
          {!workouts && !loadError && slow && (
            <div role="status" className="rounded-2xl bg-amber-50 p-5 text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
              <p className="font-semibold">{t('tracker.log.wakingTitle')}</p>
              <p className="mt-1 text-sm leading-relaxed">{t('tracker.log.wakingText')}</p>
            </div>
          )}

          <section aria-labelledby="gym-title" className={`${tile} p-5`}>
            <div className="flex items-center gap-4">
              <span
                aria-hidden="true"
                className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent-50 text-accent-700 dark:bg-accent-400/10 dark:text-accent-400"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12" />
                </svg>
              </span>
              <div className="min-w-0">
                <h2 id="gym-title" className="text-2xl font-semibold text-slate-900 dark:text-white">
                  {t('tracker.log.gym')}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {!workouts
                    ? t('tracker.log.loadingWorkouts')
                    : lastGym?.lastDoneAt
                      ? t('tracker.log.gymLastTime', { name: lastGym.name, date: formatDay(lastGym.lastDoneAt) })
                      : t('tracker.log.gymFirst')}
                </p>
              </div>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <button type="button" disabled={!canStart} onClick={() => setChoosing('live')} className={accentButton}>
                {t('tracker.log.startNow')}
              </button>
              <button
                type="button"
                disabled={!canStart}
                onClick={() => setChoosing('past')}
                className={`${secondaryButton} justify-center disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {t('tracker.log.addPast')}
              </button>
            </div>
            {workouts?.length === 0 && (
              <p className="mt-3 text-sm">
                {t('tracker.log.noWorkouts')}{' '}
                <Link to="/dashboard/workouts/new" className="font-medium text-accent-700 underline dark:text-accent-400">
                  {t('tracker.log.createWorkout')}
                </Link>
              </p>
            )}
          </section>

          <section aria-labelledby="boulder-title" className={`${tile} p-5`}>
            <div className="flex items-center gap-4">
              <span
                aria-hidden="true"
                className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
                </svg>
              </span>
              <div className="min-w-0">
                <h2 id="boulder-title" className="text-2xl font-semibold text-slate-900 dark:text-white">
                  {t('tracker.log.bouldering')}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {!places
                    ? t('tracker.places.loading')
                    : lastPlace?.lastVisitAt
                      ? t('tracker.log.boulderLastTime', { name: placeName(lastPlace), date: formatDay(lastPlace.lastVisitAt) })
                      : t('tracker.log.boulderFirst')}
                </p>
              </div>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <button type="button" disabled={!places} onClick={() => setChoosingPlace('live')} className={accentButton}>
                {t('tracker.log.startNow')}
              </button>
              <button
                type="button"
                disabled={!places}
                onClick={() => setChoosingPlace('past')}
                className={`${secondaryButton} justify-center disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {t('tracker.log.addPast')}
              </button>
            </div>
          </section>

          {recent.length > 0 && (
            <section aria-labelledby="recent-title" className="pt-2">
              <div className="flex items-center justify-between gap-3">
                <h2 id="recent-title" className="font-sans text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">
                  {t('tracker.log.recent')}
                </h2>
                <Link
                  to="/dashboard/workouts"
                  className="inline-flex min-h-11 items-center text-sm font-medium text-accent-700 dark:text-accent-400"
                >
                  {t('tracker.log.allWorkouts')}
                </Link>
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400">{t('tracker.log.recentHint')}</p>
              <ul className={`${tile} mt-3 divide-y divide-slate-200 dark:divide-slate-800`}>
                {recent.map((workout) => (
                  <li key={workout.id}>
                    <button
                      type="button"
                      disabled={startingId !== null}
                      onClick={() => start('live', workout)}
                      className="flex min-h-14 w-full items-center gap-3 px-5 py-2 text-left disabled:cursor-wait"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-slate-900 dark:text-white">{workout.name}</span>
                        <span className="block text-sm text-slate-500 dark:text-slate-400">
                          {startingId === workout.id
                            ? t('tracker.log.starting')
                            : `${t('tracker.workouts.exerciseCount', { count: workout.exerciseNames.length })} · ${formatDay(workout.lastDoneAt ?? '')}`}
                        </span>
                      </span>
                      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-slate-400">
                        <path d="m9 18 6-6-6-6" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {choosingPlace && places && (
        <PlaceChooser
          title={choosingPlace === 'live' ? t('tracker.bouldering.chooseLive') : t('tracker.bouldering.choosePast')}
          initialPlaces={places}
          startingPlaceId={startingPlaceId}
          error={startError}
          onPick={(place) => startBouldering(choosingPlace, place)}
          onClose={() => setChoosingPlace(null)}
        />
      )}

      {choosing && workouts && (
        <WorkoutChooser
          mode={choosing}
          workouts={workouts}
          startingId={startingId}
          error={startError}
          onPick={(workout) => start(choosing, workout)}
          onClose={() => setChoosing(null)}
        />
      )}
    </div>
  )
}
