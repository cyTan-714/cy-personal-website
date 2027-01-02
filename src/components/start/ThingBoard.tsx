import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsDark } from '../../hooks/useIsDark'
import type { useStartLists } from '../../hooks/useStartLists'
import type { useStartSession } from '../../hooks/useStartSession'
import { pictureUrl } from '../../lib/island/map'
import { thingName, type LogThing } from '../../lib/logThings'
import { placeName } from '../../lib/tracker'
import { placeLine, recentPlaces, startOrder, workoutLine } from '../../lib/upNext'
import CoverArt from '../tracker/CoverArt'
import KitRow from './KitRow'
import OwnRows from './OwnRows'

// How many workouts and places are listed; the rest are a tap away in the choosers
const WORKOUTS_SHOWN = 4
const PLACES_SHOWN = 3

type Props = {
  thing: LogThing
  when: 'now' | 'earlier'
  note: ReactNode // instead of the hint, while you add details to a day
  lists: ReturnType<typeof useStartLists>
  session: ReturnType<typeof useStartSession>
  onMore: (what: 'workout' | 'place') => void // opens the list of all of them
}

// What the board says about the thing you picked: your workouts, the places you climb at, a run's or a hike's two ways
// in, or one sport to add. Runs, hikes and other sports are always added afterwards, so Now only changes their hint.
export default function ThingBoard({ thing, when, note, lists, session, onMore }: Props) {
  const { t } = useTranslation()
  const night = useIsDark()
  const { workouts, places, error } = lists
  const { startingId, startingPlaceId, startingFoot, startingActivity } = session
  const mode = when === 'now' ? 'live' : 'past'
  const go = when === 'now' ? 'play' : 'clock'
  const busy = startingId !== null || startingPlaceId !== null || startingFoot !== null || startingActivity !== null
  const starting = t('tracker.log.starting')
  // you have no workouts yet, or the list didn't load
  const nothingToTap = (thing === 'gym' && (workouts ? workouts.length === 0 : error)) || (thing === 'bouldering' && !places && error)

  function hint() {
    if (thing === 'gym') return when === 'now' ? t('tracker.start.board.gymNow') : t('tracker.start.board.gymEarlier')
    if (thing === 'bouldering') return when === 'now' ? t('tracker.start.board.placeNow') : t('tracker.start.board.placeEarlier')
    if (thing === 'run' || thing === 'hike') return when === 'now' ? t('tracker.foot.startHintNow') : t('tracker.foot.startHintEarlier')
    return when === 'now' ? t('tracker.activity.startHint') : t('tracker.start.board.sportEarlier')
  }

  function gym() {
    if (!workouts) return !error && <p className="kit-quiet">{t('tracker.log.loadingWorkouts')}</p>
    const ordered = startOrder(workouts)
    return (
      <ul className="kit-rows">
        {ordered.slice(0, WORKOUTS_SHOWN).map((workout, index) => {
          // "Up next" only means something when there's more than one to choose from
          const next = index === 0 && ordered.length > 1
          return (
            <KitRow
              key={workout.id}
              picture={<CoverArt cover={workout.cover} className="kit-cover" />}
              title={workout.name}
              badge={next ? t('tracker.start.upNext') : undefined}
              line={startingId === workout.id ? starting : workoutLine(t, workout)}
              icon={go}
              main={index === 0}
              disabled={busy}
              onClick={() => void session.start(mode, workout)}
            />
          )
        })}
        {ordered.length === 0 && <KitRow title={t('tracker.start.board.newWorkout')} line={t('tracker.log.noWorkouts')} icon="plus" main to="/dashboard/workouts/new" />}
        {ordered.length > WORKOUTS_SHOWN ? (
          <KitRow title={t('tracker.start.anotherWorkout')} icon="more" disabled={busy} onClick={() => onMore('workout')} />
        ) : (
          ordered.length > 0 && <KitRow title={t('tracker.start.yourWorkouts')} icon="more" to="/dashboard/workouts" />
        )}
      </ul>
    )
  }

  function bouldering() {
    if (!places) return !error && <p className="kit-quiet">{t('tracker.places.loading')}</p>
    const climbed = recentPlaces(places).slice(0, PLACES_SHOWN)
    return (
      <ul className="kit-rows">
        {climbed.map((place, index) => (
          <KitRow
            key={place.id}
            title={placeName(place)}
            line={startingPlaceId === place.id ? starting : placeLine(t, place)}
            icon={go}
            main={index === 0}
            disabled={busy}
            onClick={() => void session.startBouldering(mode, place)}
          />
        ))}
        {climbed.length > 0 ? (
          <KitRow title={t('tracker.start.anotherPlace')} icon="more" disabled={busy} onClick={() => onMore('place')} />
        ) : (
          <KitRow title={t('tracker.start.choosePlace')} line={t('tracker.start.board.placeLine')} icon="plus" main disabled={busy} onClick={() => onMore('place')} />
        )}
      </ul>
    )
  }

  function foot(type: 'run' | 'hike') {
    return (
      <ul className="kit-rows">
        <KitRow
          title={t('tracker.foot.importFile')}
          line={startingFoot === 'file' ? starting : t('tracker.foot.importFileLine')}
          icon="file"
          main
          disabled={busy}
          onClick={() => void session.startFoot('file', type)}
        />
        <KitRow
          title={t('tracker.foot.byHand')}
          line={startingFoot === 'hand' ? starting : t('tracker.foot.byHandLine')}
          icon="hand"
          disabled={busy}
          onClick={() => void session.startFoot('hand', type)}
        />
      </ul>
    )
  }

  function choices() {
    if (thing === 'gym') return gym()
    if (thing === 'bouldering') return bouldering()
    if (thing === 'run' || thing === 'hike') return foot(thing)
    if (thing === 'other') return <OwnRows disabled={busy} startingId={startingActivity?.ownId} onStart={(own) => void session.startActivity('other', own)} />
    return (
      <>
        <ul className="kit-rows">
          <KitRow
            title={t(`tracker.activity.add.${thing}`)}
            line={startingActivity ? starting : t(`tracker.activity.lines.${thing}`)}
            icon="plus"
            main
            disabled={busy}
            onClick={() => void session.startActivity(thing, null)}
          />
        </ul>
        {/* one choice leaves room for a good look at it */}
        <img src={pictureUrl(`log-${thing}`, night)} alt="" draggable={false} className="kit-picture" />
      </>
    )
  }

  return (
    <>
      <h2 id="kit-title" className="kit-title">
        {thingName(thing)}
      </h2>
      {note ?? (!nothingToTap && <p className="kit-hint">{hint()}</p>)}
      {choices()}
    </>
  )
}
