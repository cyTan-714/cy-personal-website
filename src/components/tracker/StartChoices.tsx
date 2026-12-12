import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useStartSession } from '../../hooks/useStartSession'
import { getPlaces, getWorkouts, placeName, type PlaceListItem, type WorkoutListItem } from '../../lib/tracker'
import { placeLine, recentPlaces, startOrder, workoutLine } from '../../lib/upNext'
import { formError } from '../formStyles'
import PlaceChooser from './PlaceChooser'
import WorkoutChooser from './WorkoutChooser'

type Props = {
  headingLevel: 2 | 3 // h3 in the start sheet (its title is the h2), h2 on the start page
}

type When = 'now' | 'earlier'

// After this long without an answer, the server is probably asleep, so it says so
const SLOW_MS = 2500
// How many workouts and places are listed; the rest are a tap away in the choosers
const WORKOUTS_SHOWN = 4
const PLACES_SHOWN = 2

const groupHeading =
  'mt-5 mb-1 flex items-center gap-2 font-sans text-xs font-semibold tracking-[0.06em] text-slate-500 uppercase dark:text-slate-400'
const row = 'flex min-h-15 w-full items-center gap-3 py-2 text-left text-slate-900 disabled:cursor-wait dark:text-white'
const moreRow =
  'flex min-h-13 w-full items-center gap-3 text-left text-[15px] font-semibold text-accent-700 hover:text-accent-800 dark:text-accent-400 dark:hover:text-accent-300'

function Chevron() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d="m9 18 6-6-6-6" />
    </svg>
  )
}

// Now: a play triangle. Done earlier: a clock.
function WhenIcon({ when }: { when: When }) {
  return when === 'now' ? (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}

// The round button at the end of a row: solid green for the workout up next, pale for the rest,
// amber for a place
function RowAction({ kind, when }: { kind: 'next' | 'gym' | 'place'; when: When }) {
  const colour = {
    next: 'bg-accent-700 text-white dark:bg-accent-400 dark:text-slate-950',
    gym: 'bg-accent-50 text-accent-700 dark:bg-accent-400/10 dark:text-accent-400',
    place: 'bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300',
  }[kind]
  return (
    <span aria-hidden="true" className={`flex size-9 shrink-0 items-center justify-center rounded-full ${colour}`}>
      <WhenIcon when={when} />
    </span>
  )
}

// The round icon at the end of a run or hike row: a file to import, or a pencil to type it in
function FootAction({ how }: { how: 'file' | 'hand' }) {
  return (
    <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-400">
      {how === 'file' ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
          <path d="M14 2v4a2 2 0 0 0 2 2h4" />
          <path d="M12 12v6" />
          <path d="m15 15-3-3-3 3" />
        </svg>
      ) : (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5Z" />
          <path d="m15 5 4 4" />
        </svg>
      )}
    </span>
  )
}

// What you can start: a gym workout or a bouldering place, now or done earlier, a run or hike (always
// added afterwards), plus a way to log your weight instead. The start sheet (the Log tab) and the start
// page (/dashboard/log) share it.
export default function StartChoices({ headingLevel }: Props) {
  const { t } = useTranslation()
  const [when, setWhen] = useState<When>('now')
  const [workouts, setWorkouts] = useState<WorkoutListItem[] | null>(null)
  const [places, setPlaces] = useState<PlaceListItem[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [slow, setSlow] = useState(false)
  const [choosingWorkout, setChoosingWorkout] = useState(false)
  const [choosingPlace, setChoosingPlace] = useState(false)
  const { start, startBouldering, startFoot, startingId, startingPlaceId, startingFoot, error: startError } = useStartSession()
  const mode = when === 'now' ? 'live' : 'past'
  const Heading = headingLevel === 2 ? 'h2' : 'h3'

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

  const ordered = workouts ? startOrder(workouts) : []
  const shownWorkouts = ordered.slice(0, WORKOUTS_SHOWN)
  // "Up next" only means something when there's more than one to choose from
  const upNextId = ordered.length > 1 ? ordered[0].id : null
  const climbed = places ? recentPlaces(places).slice(0, PLACES_SHOWN) : []
  const busy = startingId !== null || startingPlaceId !== null || startingFoot !== null

  function item(key: string | number, children: ReactNode) {
    return (
      <li key={key} className="border-t border-slate-100 dark:border-slate-800">
        {children}
      </li>
    )
  }

  return (
    <div>
      <div role="group" aria-label={t('tracker.start.when')} className="grid grid-cols-2 gap-1 rounded-[14px] bg-slate-100 p-1 dark:bg-slate-800">
        {(['now', 'earlier'] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={when === option}
            onClick={() => setWhen(option)}
            className={`min-h-10 rounded-[10px] text-sm transition ${
              when === option
                ? 'bg-white font-semibold text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white'
                : 'font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {option === 'now' ? t('tracker.start.now') : t('tracker.start.earlier')}
          </button>
        ))}
      </div>
      <p className="mt-1.5 px-0.5 text-[13px] text-slate-500 dark:text-slate-400">
        {when === 'now' ? t('tracker.start.nowHint') : t('tracker.start.earlierHint')}
      </p>

      {(loadError || startError) && (
        <p role="alert" className={`mt-3 ${formError}`}>
          {startError ?? loadError}
        </p>
      )}

      {/* The free server sleeps when nobody's around; the first load wakes it up */}
      {!workouts && !loadError && slow && (
        <div role="status" className="mt-3 rounded-2xl bg-amber-50 p-4 text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
          <p className="font-semibold">{t('tracker.log.wakingTitle')}</p>
          <p className="mt-1 text-sm leading-relaxed">{t('tracker.log.wakingText')}</p>
        </div>
      )}

      <Heading className={groupHeading}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12" />
        </svg>
        {t('tracker.log.gym')}
      </Heading>
      {!workouts ? (
        !loadError && <p className="py-3 text-sm text-slate-500 dark:text-slate-400">{t('tracker.log.loadingWorkouts')}</p>
      ) : workouts.length === 0 ? (
        <p className="py-3 text-sm">
          {t('tracker.log.noWorkouts')}{' '}
          <Link to="/dashboard/workouts/new" className="font-medium text-accent-700 underline dark:text-accent-400">
            {t('tracker.log.createWorkout')}
          </Link>
        </p>
      ) : (
        <ul>
          {shownWorkouts.map((workout) =>
            item(
              workout.id,
              <button type="button" disabled={busy} onClick={() => start(mode, workout)} className={row}>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 font-semibold">
                    {workout.name}
                    {workout.id === upNextId && (
                      <span className="rounded-full bg-accent-50 px-2 text-[11px] font-semibold text-accent-800 dark:bg-accent-400/10 dark:text-accent-300">
                        {t('tracker.start.upNext')}
                      </span>
                    )}
                  </span>
                  <span className="block text-[13px] text-slate-500 dark:text-slate-400">
                    {startingId === workout.id ? t('tracker.log.starting') : workoutLine(t, workout)}
                  </span>
                </span>
                <RowAction kind={workout.id === upNextId ? 'next' : 'gym'} when={when} />
              </button>,
            ),
          )}
          {/* More workouts than fit: the chooser lists them all. Otherwise, the workouts page. */}
          {item(
            'more',
            ordered.length > WORKOUTS_SHOWN ? (
              <button type="button" onClick={() => setChoosingWorkout(true)} className={moreRow}>
                <span className="flex-1">{t('tracker.start.anotherWorkout')}</span>
                <Chevron />
              </button>
            ) : (
              <Link to="/dashboard/workouts" className={moreRow}>
                <span className="flex-1">{t('tracker.start.yourWorkouts')}</span>
                <Chevron />
              </Link>
            ),
          )}
        </ul>
      )}

      <Heading className={groupHeading}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
        </svg>
        {t('tracker.log.bouldering')}
      </Heading>
      {!places ? (
        !loadError && <p className="py-3 text-sm text-slate-500 dark:text-slate-400">{t('tracker.places.loading')}</p>
      ) : (
        <ul>
          {climbed.map((place) =>
            item(
              place.id,
              <button type="button" disabled={busy} onClick={() => startBouldering(mode, place)} className={row}>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{placeName(place)}</span>
                  <span className="block text-[13px] text-slate-500 dark:text-slate-400">
                    {startingPlaceId === place.id ? t('tracker.log.starting') : placeLine(t, place)}
                  </span>
                </span>
                <RowAction kind="place" when={when} />
              </button>,
            ),
          )}
          {item(
            'more',
            <button type="button" onClick={() => setChoosingPlace(true)} className={moreRow}>
              <span className="flex-1">{climbed.length > 0 ? t('tracker.start.anotherPlace') : t('tracker.start.choosePlace')}</span>
              <Chevron />
            </button>,
          )}
        </ul>
      )}

      {/* The tracker doesn't record GPS, so a run or hike is added afterwards, whichever of Now and
          Done earlier is chosen: only the hint changes */}
      <Heading className={groupHeading}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-sky-700 dark:text-sky-400">
          <circle cx="6" cy="19" r="3" />
          <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
          <circle cx="18" cy="5" r="3" />
        </svg>
        {t('tracker.foot.startHeading')}
      </Heading>
      <p className="mb-1 text-[13px] leading-snug text-slate-600 dark:text-slate-400">
        {when === 'now' ? t('tracker.foot.startHintNow') : t('tracker.foot.startHintEarlier')}
      </p>
      <ul>
        {item(
          'file',
          <button type="button" disabled={busy} onClick={() => startFoot('file')} className={row}>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2 font-semibold">
                {t('tracker.foot.importFile')}
                <span className="rounded-full bg-sky-50 px-2 text-[11px] font-semibold text-sky-800 dark:bg-sky-400/10 dark:text-sky-300">
                  {t('tracker.foot.new')}
                </span>
              </span>
              <span className="block text-[13px] text-slate-500 dark:text-slate-400">
                {startingFoot === 'file' ? t('tracker.log.starting') : t('tracker.foot.importFileLine')}
              </span>
            </span>
            <FootAction how="file" />
          </button>,
        )}
        {item(
          'hand',
          <button type="button" disabled={busy} onClick={() => startFoot('hand')} className={row}>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{t('tracker.foot.byHand')}</span>
              <span className="block text-[13px] text-slate-500 dark:text-slate-400">
                {startingFoot === 'hand' ? t('tracker.log.starting') : t('tracker.foot.byHandLine')}
              </span>
            </span>
            <FootAction how="hand" />
          </button>,
        )}
      </ul>

      <Link
        to="/dashboard/weight"
        className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-[14px] bg-slate-100 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="5" r="3" />
          <path d="M6.5 8a2 2 0 0 0-1.9 1.5L2.1 18.5A2 2 0 0 0 4 21h16a2 2 0 0 0 1.9-2.5L19.4 9.5A2 2 0 0 0 17.5 8Z" />
        </svg>
        {t('tracker.start.logWeight')}
      </Link>

      {choosingWorkout && (
        <WorkoutChooser
          mode={mode}
          workouts={ordered}
          startingId={startingId}
          error={startError}
          onPick={(workout) => start(mode, workout)}
          onClose={() => setChoosingWorkout(false)}
        />
      )}
      {choosingPlace && places && (
        <PlaceChooser
          title={mode === 'live' ? t('tracker.bouldering.chooseLive') : t('tracker.bouldering.choosePast')}
          initialPlaces={places}
          startingPlaceId={startingPlaceId}
          error={startError}
          onPick={(place) => startBouldering(mode, place)}
          onClose={() => setChoosingPlace(false)}
        />
      )}
    </div>
  )
}
