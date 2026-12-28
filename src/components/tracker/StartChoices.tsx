import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useStartSession } from '../../hooks/useStartSession'
import { KINDS_AT } from '../../lib/island/kinds'
import { daysAgo } from '../../lib/pendingSession'
import { dayLabel, formatDate, getPlaces, getWorkouts, kindName, localDay, placeName, type IslandPlace, type PlaceListItem, type TrainedAs, type WorkoutListItem } from '../../lib/tracker'
import { placeLine, recentPlaces, startOrder, workoutLine } from '../../lib/upNext'
import { formError } from '../formStyles'
import CoverArt from './CoverArt'
import OtherActivities from './OtherActivities'
import PlaceChooser from './PlaceChooser'
import TrainedChoice from './TrainedChoice'
import WorkoutChooser from './WorkoutChooser'

type Props = {
  headingLevel: 2 | 3 // h3 in the start sheet (its title is the h2), h2 on the start page
  detailsFor?: DetailsFor // opens on adding details to a day you marked as trained
  place?: IslandPlace // only what you do at this place of the island (Part 135)
}

type When = 'now' | 'earlier'

// A day you marked as trained, and what you said you did when that needs one more choice here: which
// workout, which place, or a file or by hand. A sport's form opens without coming here.
export type DetailsFor = { day: string; kind: 'gym' | 'bouldering' | 'run' | 'hike' | null }

// After this long without an answer, the server is probably asleep, so it says so
const SLOW_MS = 2500
// How many workouts and places are listed; the rest are a tap away in the choosers
const WORKOUTS_SHOWN = 4
const PLACES_SHOWN = 2

const groupHeading =
  'mt-5 mb-1 flex items-center gap-2 font-sans text-xs font-semibold tracking-[0.06em] text-slate-500 uppercase dark:text-slate-400'
// On phones (Part 105) each choice is a clay tile of its own with a picture on the left (start-tile)
const row =
  'start-tile phone-slab flex min-h-15 w-full items-center gap-3 py-2 text-left text-slate-900 disabled:cursor-wait dark:text-white'
// A run or hike's two ways in: on phones, rows pressed into the runs and hikes tile
const subRow =
  'start-sub phone-inset flex min-h-15 w-full items-center gap-3 py-2 text-left text-slate-900 disabled:cursor-wait dark:text-white'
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

// Phones only: the square picture at the start of a row, pressed into the tile
function RowIcon({ tone, children }: { tone: 'place' | 'foot'; children: ReactNode }) {
  const colour = tone === 'place' ? 'text-amber-700 dark:text-amber-300' : 'text-sky-700 dark:text-sky-400'
  return (
    <span aria-hidden="true" className={`phone-inset hidden size-13 shrink-0 items-center justify-center rounded-2xl max-sm:flex ${colour}`}>
      {children}
    </span>
  )
}

const mountain = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
  </svg>
)

// The round button at the end of a row: solid green for the workout up next, pale for the rest,
// amber for a place
function RowAction({ kind, when }: { kind: 'next' | 'gym' | 'place'; when: When }) {
  const colour = {
    next: 'bg-accent-700 text-white dark:bg-accent-400 dark:text-slate-950',
    gym: 'bg-accent-50 text-accent-700 dark:bg-accent-400/10 dark:text-accent-400',
    place: 'bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300',
  }[kind]
  return (
    <span aria-hidden="true" className={`flex size-9 shrink-0 items-center justify-center rounded-full max-sm:size-10 ${kind === 'next' ? 'phone-glow' : ''} ${colour}`}>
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

// What you can start: "I trained today" with nothing to fill in, a gym workout or a bouldering place, now or done earlier, a run or hike (always
// added afterwards), another sport (always afterwards too), plus a way to log your weight instead. The start sheet (the Log tab) and the start
// page (/dashboard/log) share it.
export default function StartChoices({ headingLevel, detailsFor, place }: Props) {
  const { t } = useTranslation()
  const [when, setWhen] = useState<When>(detailsFor ? 'earlier' : 'now')
  // The day you marked as trained and now say more about: what you pick below starts on that day
  const [details, setDetails] = useState<DetailsFor | null>(detailsFor ?? null)
  const only = details?.kind ?? null // the one part to show, or null for all of them
  const [workouts, setWorkouts] = useState<WorkoutListItem[] | null>(null)
  const [places, setPlaces] = useState<PlaceListItem[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [slow, setSlow] = useState(false)
  const [choosingWorkout, setChoosingWorkout] = useState(false)
  const [choosingPlace, setChoosingPlace] = useState(false)
  const { start, startBouldering, startFoot, startActivity, startingId, startingPlaceId, startingFoot, startingActivity, error: startError } =
    useStartSession(details?.day)
  const mode = when === 'now' ? 'live' : 'past'
  // Everything counts at Pip's Home, so that's the whole list
  const kindsHere = place && place !== 'home' ? KINDS_AT[place] : null
  const shows = (kind: 'gym' | 'bouldering' | 'run' | 'hike') => (only ? only === kind : !kindsHere || kindsHere.some((one) => one.type === kind))
  const footType = shows('run') ? 'run' : 'hike'
  const sportsHere = kindsHere?.flatMap((one) => one.sport ?? [])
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
  const busy = startingId !== null || startingPlaceId !== null || startingFoot !== null || startingActivity !== null

  function pickWhen(option: When) {
    setWhen(option)
    setDetails(null)
  }

  // A sport's form opens straight away. The gym, bouldering, a run and a hike need one more choice
  // (which workout, which place, a file or by hand), so those are picked below.
  function addDetails(day: string, as: TrainedAs) {
    if (as?.type === 'activity') {
      void startActivity(as.sport ?? 'other', as.ownActivity, day)
      return
    }
    setWhen('earlier')
    setDetails({ day, kind: as?.type ?? null })
  }

  function detailsTitle({ day, kind }: DetailsFor) {
    if (kind) return t('tracker.start.trained.detailsKind', { what: kindName({ type: kind }), day: dayLabel(day) })
    if (day === localDay(new Date())) return t('tracker.start.trained.detailsToday')
    if (day === daysAgo(1)) return t('tracker.start.trained.detailsYesterday')
    return t('tracker.start.trained.detailsDay', { day: formatDate(day) })
  }

  function item(key: string | number, children: ReactNode) {
    return (
      <li key={key} className="border-t border-slate-100 dark:border-slate-800 max-sm:border-0">
        {children}
      </li>
    )
  }

  return (
    <div>
      <div role="group" aria-label={t('tracker.start.when')} className="start-seg grid grid-cols-2 gap-1 rounded-[14px] bg-slate-100 p-1 dark:bg-slate-800">
        {(['now', 'earlier'] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={when === option}
            onClick={() => pickWhen(option)}
            className={`start-seg-btn min-h-10 rounded-[10px] text-sm transition ${
              when === option
                ? 'bg-white font-semibold text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white'
                : 'font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {option === 'now' ? t('tracker.start.now') : t('tracker.start.earlier')}
          </button>
        ))}
      </div>
      {/* While adding details, the day is known already, so there's nothing to explain. The hint is about
          workouts and climbing places, so it needs one of those to be there. */}
      {!details && (shows('gym') || shows('bouldering')) && (
        <p className="mt-1.5 flex gap-2 px-0.5 text-[13px] text-slate-500 max-sm:mt-3 max-sm:px-1.5 max-sm:text-sm dark:text-slate-400">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="mt-px hidden shrink-0 max-sm:block">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
          <span>{when === 'now' ? t('tracker.start.nowHint') : t('tracker.start.earlierHint')}</span>
        </p>
      )}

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

      {details ? (
        <div role="status" className="mt-4 rounded-2xl bg-accent-50 p-3.5 text-accent-900 dark:bg-accent-400/10 dark:text-accent-200">
          <p className="font-semibold">{detailsTitle(details)}</p>
          <p className="mt-0.5 text-sm leading-snug">{only ? t(`tracker.start.trained.next.${only === 'hike' ? 'run' : only}`) : t('tracker.start.trained.detailsText')}</p>
        </div>
      ) : (
        // key: Now and Done earlier each start afresh
        <TrainedChoice key={when} when={when} only={kindsHere} disabled={busy} onAddDetails={addDetails} />
      )}

      {shows('gym') && (
        <>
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
            <ul className="max-sm:space-y-2.5">
              {shownWorkouts.map((workout) =>
                item(
                  workout.id,
                  <button type="button" disabled={busy} onClick={() => start(mode, workout)} className={`${row} ${workout.id === upNextId ? 'start-next' : ''}`}>
                    <span aria-hidden="true" className="hidden shrink-0 max-sm:block">
                      <CoverArt cover={workout.cover} className="size-13 rounded-2xl" />
                    </span>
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
        </>
      )}

      {shows('bouldering') && (
        <>
          <Heading className={groupHeading}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
            </svg>
            {t('tracker.log.bouldering')}
          </Heading>
          {!places ? (
            !loadError && <p className="py-3 text-sm text-slate-500 dark:text-slate-400">{t('tracker.places.loading')}</p>
          ) : (
            <ul className="max-sm:space-y-2.5">
              {climbed.map((place) =>
                item(
                  place.id,
                  <button type="button" disabled={busy} onClick={() => startBouldering(mode, place)} className={row}>
                    <RowIcon tone="place">{mountain}</RowIcon>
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
        </>
      )}

      {/* The tracker doesn't record GPS, so a run or hike is added afterwards, whichever of Now and
          Done earlier is chosen: only the hint changes */}
      {/* On phones runs and hikes is one tile: the heading and its hint, then its two ways in, pressed
          into it (start-group), so they read as parts of it rather than more choices */}
      {(shows('run') || shows('hike')) && (
        <div className="start-group phone-slab">
        <div className="start-info">
          <RowIcon tone="foot">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="14.5" cy="4" r="1.8" />
              <path d="m6 21 3-5 3 2 1-6-3-1-3 3" />
              <path d="m13 12 3 3h3.5" />
              <path d="M10 11 13 8l3 1 1 3" />
            </svg>
          </RowIcon>
          <div className="min-w-0">
            <Heading className={`${groupHeading} max-sm:mt-0 max-sm:mb-0.5 max-sm:text-[15px] max-sm:tracking-normal max-sm:text-slate-900 max-sm:normal-case max-sm:dark:text-white`}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-sky-700 max-sm:hidden dark:text-sky-400">
                <circle cx="6" cy="19" r="3" />
                <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
                <circle cx="18" cy="5" r="3" />
              </svg>
              {t('tracker.foot.startHeading')}
            </Heading>
            <p className="mb-1 text-[13px] leading-snug text-slate-600 max-sm:mb-0 dark:text-slate-400">
              {when === 'now' ? t('tracker.foot.startHintNow') : t('tracker.foot.startHintEarlier')}
            </p>
          </div>
        </div>
        <ul className="max-sm:mt-3 max-sm:space-y-2">
          {item(
            'file',
            <button type="button" disabled={busy} onClick={() => startFoot('file', footType)} className={subRow}>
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
            <button type="button" disabled={busy} onClick={() => startFoot('hand', footType)} className={subRow}>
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
        </div>
      )}

      {/* Another sport's form opens without coming here, so details for one kind never need these */}
      {!only && sportsHere?.length !== 0 && (
        <>
          <Heading className={groupHeading}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M5.7 5.6c3.7 3.2 3.7 9.6 0 12.8M18.3 5.6c-3.7 3.2-3.7 9.6 0 12.8" />
            </svg>
            {t('tracker.activity.startHeading')}
          </Heading>
          {/* Like a run, another sport is added afterwards, so Now needs a word about it */}
          {when === 'now' && <p className="text-[13px] leading-snug text-slate-600 dark:text-slate-400">{t('tracker.activity.startHint')}</p>}
          <OtherActivities only={sportsHere} disabled={busy} starting={startingActivity} onStart={startActivity} />
        </>
      )}

      {!only && !kindsHere && (
        <Link
          to="/dashboard/weight"
          className="start-weight phone-slab mt-4 flex min-h-12 items-center justify-center gap-2 rounded-[14px] bg-slate-100 max-sm:mt-5 max-sm:border text-sm font-semibold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="5" r="3" />
            <path d="M6.5 8a2 2 0 0 0-1.9 1.5L2.1 18.5A2 2 0 0 0 4 21h16a2 2 0 0 0 1.9-2.5L19.4 9.5A2 2 0 0 0 17.5 8Z" />
          </svg>
          {t('tracker.start.logWeight')}
        </Link>
      )}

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
