import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import Scene from '../components/scene/Scene'
import ScenePip from '../components/scene/ScenePip'
import LogThings from '../components/start/LogThings'
import PendingBoard from '../components/start/PendingBoard'
import ThingBoard from '../components/start/ThingBoard'
import PlaceChooser from '../components/tracker/PlaceChooser'
import TrainedChoice from '../components/tracker/TrainedChoice'
import WorkoutChooser from '../components/tracker/WorkoutChooser'
import { usePageMeta } from '../hooks/usePageMeta'
import { usePendingSession } from '../hooks/usePendingSession'
import { useScreen } from '../hooks/useScreen'
import { useStartLists } from '../hooks/useStartLists'
import { useStartSession } from '../hooks/useStartSession'
import { thingOf, type LogThing } from '../lib/logThings'
import { daysAgo } from '../lib/pendingSession'
import { dayLabel, formatDate, kindName, localDay, type TrainedAs } from '../lib/tracker'
import { startOrder } from '../lib/upNext'

// The kinds that need one more choice here before their form opens
const DETAIL_KINDS = ['gym', 'bouldering', 'run', 'hike'] as const

// A day you marked as trained, and what you said you did when that needs one more choice here: which
// workout, which place, or a file or by hand. A sport's form opens without coming here.
type DetailsFor = { day: string; kind: (typeof DETAIL_KINDS)[number] | null }

// ?day=2026-12-22&kind=gym: Add details on a day you marked as trained, and what you said you did
function detailsIn(params: URLSearchParams): DetailsFor | null {
  const day = params.get('day') ?? ''
  if (!/^20[2-9]\d-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day)) || day > localDay(new Date())) return null
  return { day, kind: DETAIL_KINDS.find((kind) => kind === params.get('kind')) ?? null }
}

// "What are we logging?", the Log tab (Part 177): pick one of ten things and the board shows what you can start with it,
// now or done earlier. Computers have a plaza, with the things on stones around a bowl; phones and tablets have Pip's kit
// room, where they hang from a shelf. "I trained today" takes the board over, and so does a session still in progress.
export default function LogStart() {
  const { t } = useTranslation()
  usePageMeta({ title: t('tracker.logSession') })
  const [searchParams] = useSearchParams()
  const pending = usePendingSession()
  const desk = useScreen() === 'desk'
  const board = useRef<HTMLElement>(null)
  const [details, setDetails] = useState(() => detailsIn(searchParams))
  const [when, setWhen] = useState<'now' | 'earlier'>(details ? 'earlier' : 'now')
  const [thing, setThing] = useState<LogThing>(details?.kind ?? 'gym')
  const [trained, setTrained] = useState(false)
  const [choosing, setChoosing] = useState<'workout' | 'place' | null>(null)
  const lists = useStartLists()
  const session = useStartSession(details?.day)
  const mode = when === 'now' ? 'live' : 'past'
  const shown = pending ? thingOf(pending) : thing
  const problem = session.error ?? lists.error

  // On phones the sign for it is under the board, so the board may have gone off the top of the screen
  function openTrained(open: boolean) {
    setTrained(open)
    if (!desk) board.current?.scrollIntoView({ block: 'start' })
  }

  function pickThing(one: LogThing) {
    setThing(one)
    setTrained(false)
  }

  function pickWhen(option: 'now' | 'earlier') {
    setWhen(option)
    setDetails(null)
  }

  // A sport's form opens straight away. The gym, bouldering, a run and a hike need one more choice
  // (which workout, which place, a file or by hand), so those are picked on the board.
  function addDetails(day: string, as: TrainedAs) {
    setTrained(false)
    if (as?.type === 'activity') {
      void session.startActivity(as.sport ?? 'other', as.ownActivity, day)
      return
    }
    const kind = DETAIL_KINDS.find((one) => one === as?.type) ?? null
    setWhen('earlier')
    setDetails({ day, kind })
    if (kind) setThing(kind)
  }

  function detailsTitle({ day, kind }: DetailsFor) {
    if (kind) return t('tracker.start.trained.detailsKind', { what: kindName({ type: kind }), day: dayLabel(day) })
    if (day === localDay(new Date())) return t('tracker.start.trained.detailsToday')
    if (day === daysAgo(1)) return t('tracker.start.trained.detailsYesterday')
    return t('tracker.start.trained.detailsDay', { day: formatDate(day) })
  }

  function content() {
    // key: Now and Done earlier each start afresh
    if (trained) return <TrainedChoice key={when} board when={when} disabled={false} onAddDetails={addDetails} />
    if (pending) return <PendingBoard session={pending} />
    return (
      <ThingBoard
        key={thing}
        thing={thing}
        when={when}
        lists={lists}
        session={session}
        onMore={setChoosing}
        note={
          details && (
            <div role="status" className="kit-slip">
              <b>{detailsTitle(details)}</b>
              <p>{details.kind ? t(`tracker.start.trained.next.${details.kind === 'hike' ? 'run' : details.kind}`) : t('tracker.start.trained.detailsText')}</p>
            </div>
          )
        }
      />
    )
  }

  return (
    <>
      <Scene look="kit" title={t('tracker.log.startTitle')} back={{ to: '/dashboard', label: t('tracker.tabs.home') }}>
        {(!pending || trained) && (
          <div role="group" aria-label={t('tracker.start.when')} className="kit-when">
            {(['now', 'earlier'] as const).map((option) => (
              <button key={option} type="button" aria-pressed={when === option} onClick={() => pickWhen(option)}>
                {option === 'now' ? t('tracker.start.now') : t('tracker.start.earlier')}
              </button>
            ))}
          </div>
        )}
        <LogThings picked={trained ? null : shown} only={pending ? shown : (details?.kind ?? null)} onPick={pickThing} />
        <section ref={board} aria-labelledby="kit-title" className="cream kit-board">
          {problem && (
            <p role="alert" className="kit-slip scene-problem">
              {problem}
            </p>
          )}
          {/* The free server sleeps when nobody's around; the first load wakes it up */}
          {lists.waking && !pending && (
            <div role="status" className="kit-slip">
              <b>{t('tracker.log.wakingTitle')}</b>
              <p>{t('tracker.log.wakingText')}</p>
            </div>
          )}
          {content()}
        </section>
        <button type="button" aria-pressed={trained} onClick={() => openTrained(!trained)} className="kit-sign kit-trained">
          <span>{when === 'now' ? t('tracker.start.trained.today') : t('tracker.start.trained.earlier')}</span>
        </button>
        <Link to="/dashboard/weight" className="kit-sign kit-weight">
          <span>{t('tracker.start.logWeight')}</span>
        </Link>
        <ScenePip key={desk ? 'curl' : 'shoes'} move={desk ? 'curl' : 'shoes'} className="kit-pip" />
      </Scene>
      {choosing === 'workout' && lists.workouts && (
        <WorkoutChooser
          mode={mode}
          workouts={startOrder(lists.workouts)}
          startingId={session.startingId}
          error={session.error}
          onPick={(workout) => void session.start(mode, workout)}
          onClose={() => setChoosing(null)}
        />
      )}
      {choosing === 'place' && lists.places && (
        <PlaceChooser
          title={mode === 'live' ? t('tracker.bouldering.chooseLive') : t('tracker.bouldering.choosePast')}
          initialPlaces={lists.places}
          startingPlaceId={session.startingPlaceId}
          error={session.error}
          onPick={(place) => void session.startBouldering(mode, place)}
          onClose={() => setChoosing(null)}
        />
      )}
    </>
  )
}
