import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useSessionClock } from '../../hooks/useSessionClock'
import { useStartSession } from '../../hooks/useStartSession'
import { KINDS_AT } from '../../lib/island/kinds'
import { sizeOf } from '../../lib/island/map'
import { placeWeek } from '../../lib/island/placeWeek'
import { pendingTitle, resumePath, type PendingSession } from '../../lib/pendingSession'
import { sessionProgress } from '../../lib/sessionProgress'
import { kindName, type Island, type IslandPlace, type WeekSummary, type WorkoutListItem } from '../../lib/tracker'
import { workoutLine } from '../../lib/upNext'
import { accentButton } from '../buttonStyles'
import AskButton from './AskButton'
import HowItGrows from './HowItGrows'
import PlaceSizes from './PlaceSizes'

type Props = {
  look: 'card' | 'board' | 'panel'
  island: Island | undefined // missing from an older API: then there are no numbers
  place: IslandPlace | null // null for the whole map
  week: WeekSummary
  pending: PendingSession | null // a session in progress on this device: the card offers that instead
  upNext: WorkoutListItem | null // null when you have no workouts, or they didn't load
  onLog: (place?: IslandPlace) => void // opens the start sheet, with only what you do at that place
}

// The sign's own colours (sign-wood in index.css), the same by day and by night
const eyebrow = 'text-xs font-semibold text-(--sign-accent)'
const title = 'mt-0.5 truncate font-world text-xl leading-tight font-extrabold'
const titleWrapped = title.replace('truncate', 'text-balance')
const line = 'mt-0.5 truncate text-[13px] text-(--sign-ink-2)'

// What you can start at the place the island shows, what you did there this week, and how far it has grown.
// Pip's Home has your next workout. It's a wooden board, in one of three looks:
// - card, under the island on phones (Parts 135 and 136). On the map it tells how much of the island you've found.
// - board, twice as wide on tablets (Part 138). Its other half shows the place's three sizes, or what you've found.
// - panel, beside the place on computers (Part 138), with the sizes and the rules the ? has.
export default function PlaceCard({ look, island, place: chosen, week, pending, upNext, onLog }: Props) {
  const { t } = useTranslation()
  const map = chosen === null
  const label = t(chosen ? `tracker.island.names.${chosen}` : 'tracker.island.yours')
  // only the card has something of its own to say about the whole map; the others offer your next workout there
  const place = chosen ?? (look === 'card' ? null : 'home')
  const start = (
    <>
      <div className="flex min-h-17 items-center gap-3">
        {pending ? (
          <Continue session={pending} />
        ) : place === null ? (
          <>
            <div className="min-w-0 flex-1">
              <p className={eyebrow}>{t('tracker.island.yours')}</p>
              <p className={`${title} max-[22rem]:text-[17px]`}>
                {island ? t('tracker.island.found', { found: island.found.length, total: island.found.length + island.toFind }) : t('tracker.logSession')}
              </p>
              <p className={line}>{t('tracker.island.tapPlace')}</p>
            </div>
            <LogButton onLog={() => onLog()} />
          </>
        ) : place === 'home' ? (
          <UpNext workout={upNext} onLog={() => onLog()} />
        ) : (
          <>
            <div className="min-w-0 flex-1">
              {island && <p className={eyebrow}>{t('tracker.island.sessions', { count: sessionsAt(island, place) })}</p>}
              <p className={look === 'panel' ? titleWrapped : title}>{t(`tracker.island.sizes.${place}.${sizeOf(island, place)}`)}</p>
              {/* this week's numbers, or what you can do here. Sends and a hike together may need two lines. */}
              <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-(--sign-ink-2)">
                {placeWeek(t, place, week) || KINDS_AT[place].map((kind) => kindName(kind)).join(t('tracker.activity.listComma'))}
              </p>
            </div>
            <LogButton onLog={() => onLog(place)} />
          </>
        )}
      </div>
      {island && <Growth island={island} place={place} explained={look === 'panel'} />}
    </>
  )
  if (look === 'card') {
    return (
      <section aria-label={label} className="island-card sign-frame">
        {start}
      </section>
    )
  }
  if (look === 'board') {
    return (
      <section aria-label={label} className="island-card island-board sign-frame">
        <div>{start}</div>
        {island && (map || !place ? <Found island={island} /> : <PlaceSizes island={island} place={place} />)}
      </section>
    )
  }
  if (!place) return null
  return (
    // the key: each place's panel slides in anew
    <section key={place} aria-label={label} className="island-panel sign-frame">
      <p className="mb-3 font-world text-[1.75rem] leading-tight font-extrabold">{label}</p>
      {start}
      {island && (
        <>
          <PlaceSizes island={island} place={place} className="mt-4" />
          <p className="mt-4 border-t-2 border-dotted border-(--sign-pressed) pt-3 text-[13px] leading-relaxed text-(--sign-ink-2)">
            {t('tracker.dashboard.join.space', { first: t(`tracker.island.how.what.${place}`), second: t('tracker.island.how.keeps') })}
            {island.toFind > 0 && <span className="mt-1 block">{t('tracker.island.how.find')}</span>}
          </p>
        </>
      )}
    </section>
  )
}

// The other half of a tablet's board: the eight hidden places as eight dots, filled in once you've found them
function Found({ island }: { island: Island }) {
  const { t } = useTranslation()
  const total = island.found.length + island.toFind
  return (
    <div>
      <p className={eyebrow}>{t('tracker.island.yours')}</p>
      <p className={title}>{t('tracker.island.found', { found: island.found.length, total })}</p>
      <p className={line}>{t('tracker.island.tapPlace')}</p>
      <p aria-hidden="true" className="mt-2.5 flex gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <i key={i} className={`size-5 rounded-full ${i < island.found.length ? 'bg-accent-500' : 'bg-(--sign-pressed)'}`} />
        ))}
      </p>
    </div>
  )
}

const sessionsAt = (island: Island, place: IslandPlace) => island.places.find((one) => one.place === place)?.sessions ?? 0

function LogButton({ onLog }: { onLog: () => void }) {
  const { t } = useTranslation()
  return (
    <button type="button" onClick={onLog} aria-haspopup="dialog" className={`${accentButton} min-h-12 shrink-0`}>
      {t('tracker.island.log')}
    </button>
  )
}

// Pip's Home: the workout you did longest ago, or a way to log anything when you have no workouts
function UpNext({ workout, onLog }: { workout: WorkoutListItem | null; onLog: () => void }) {
  const { t } = useTranslation()
  const { start, startingId, error } = useStartSession()
  const starting = startingId !== null

  if (!workout) {
    return (
      <>
        <div className="min-w-0 flex-1">
          <p className={eyebrow}>{t('tracker.start.upNext')}</p>
          <p className={title}>{t('tracker.logSession')}</p>
          <Link to="/dashboard/workouts/new" className="-my-2.5 inline-flex min-h-11 items-center text-[13px] text-(--sign-ink-2) underline underline-offset-2">
            {t('tracker.island.orMake')}
          </Link>
        </div>
        <LogButton onLog={onLog} />
      </>
    )
  }
  return (
    <>
      <div className="min-w-0 flex-1">
        <p className={eyebrow}>{t('tracker.start.upNext')}</p>
        <p className={title}>{workout.name}</p>
        {error ? (
          <p role="alert" className="mt-0.5 text-[13px] leading-snug font-medium text-red-800">
            {error}
          </p>
        ) : (
          <p className={line}>{starting ? t('tracker.log.starting') : workoutLine(t, workout)}</p>
        )}
      </div>
      <button
        type="button"
        disabled={starting}
        onClick={() => start('live', workout)}
        aria-label={t('tracker.workouts.startLabel', { name: workout.name })}
        className={`${accentButton} min-h-12 shrink-0`}
      >
        {t('tracker.workouts.start')}
      </button>
    </>
  )
}

// A session in progress comes first, at every place
function Continue({ session }: { session: PendingSession }) {
  const { t } = useTranslation()
  const clock = useSessionClock(session)
  return (
    <>
      <div className="min-w-0 flex-1">
        <p className={eyebrow}>{sessionProgress(t, session)}</p>
        <p className={title}>{pendingTitle(session)}</p>
        {clock && <p className={`${line} tabular-nums`}>{clock}</p>}
      </div>
      <Link to={resumePath(session)} className={`${accentButton} min-h-12 shrink-0`}>
        {t('tracker.log.continue')}
      </Link>
    </>
  )
}

// How many more sessions until this place grows, or how many hidden places are left on the whole map, with a ?
// that explains it (Part 137), unless the explanation is right there already
function Growth({ island, place, explained }: { island: Island; place: IslandPlace | null; explained: boolean }) {
  const { t } = useTranslation()
  const [asked, setAsked] = useState(false)
  const here = island.places.find((one) => one.place === place)
  const nextAt = here?.nextAt ?? null

  function line() {
    if (!here) return island.toFind > 0 ? t('tracker.island.toFind', { count: island.toFind }) : t('tracker.island.foundAll')
    if (nextAt === null) return t('tracker.island.grown')
    if (nextAt <= here.sessions) return t('tracker.island.growing') // Pip is about to show it
    return t(place === 'home' ? 'tracker.island.homeGrows' : 'tracker.island.grows', { count: nextAt - here.sessions })
  }

  return (
    <div className="mt-2 flex items-center gap-2 border-t-2 border-dotted border-(--sign-pressed) pt-2 text-[13px] text-(--sign-ink-2)">
      <div className="min-w-0 flex-1">
        {line()}
        {here && (
          <div aria-hidden="true" className="mt-1.5 h-2 overflow-hidden rounded-full bg-(--sign-pressed)">
            <div className="h-full rounded-full bg-accent-500" style={{ width: `${nextAt === null ? 100 : Math.min(here.sessions / nextAt, 1) * 100}%` }} />
          </div>
        )}
      </div>
      {!explained && <AskButton onAsk={() => setAsked(true)} />}
      {asked && <HowItGrows island={island} place={place} onClose={() => setAsked(false)} />}
    </div>
  )
}
