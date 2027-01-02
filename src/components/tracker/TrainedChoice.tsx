import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { SPORTS, getOwnActivities, type OwnActivity } from '../../lib/activities'
import { ApiError } from '../../lib/api'
import type { PlaceKind } from '../../lib/island/kinds'
import { newId } from '../../lib/newId'
import { daysAgo } from '../../lib/pendingSession'
import { sessionsChanged } from '../../lib/sessionsChanged'
import { TRAINED_ICON } from '../../lib/sportIcons'
import { dayLabel, deleteSession, formatDate, kindName, localDay, saveTrained, type TrainedAs } from '../../lib/tracker'
import { accentButton, choiceChosen, choiceIdle, secondaryButton } from '../buttonStyles'
import { formError } from '../formStyles'
import LineIcon from './LineIcon'
import PastDayPicker from './PastDayPicker'
import SessionTypeIcon from './SessionTypeIcon'
import { accentLink, quietLink } from './trackerStyles'

type Props = {
  when: 'now' | 'earlier' // now: tapping what you did saves today. earlier: you pick the day too, then save.
  only?: PlaceKind[] // just these, for one place of the island
  board?: boolean // on the board of "What are we logging?", with nothing to open first
  disabled: boolean // something else is being started
  onAddDetails: (day: string, as: TrainedAs) => void // you want to fill in the rest after all
}

const card = 'phone-slab desk-inset rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
const line = 'block text-[13px] leading-snug text-slate-500 dark:text-slate-400'

function Icon() {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-50 text-accent-700 dark:bg-accent-400/10 dark:text-accent-400">
      <LineIcon path={TRAINED_ICON} size={22} />
    </span>
  )
}

// What you can say you did: the kinds the tracker knows, your own activities, then Something else
const KINDS: NonNullable<TrainedAs>[] = [
  ...(['gym', 'bouldering', 'run', 'hike'] as const).map((type) => ({ type, sport: null, ownActivity: null })),
  ...SPORTS.filter((sport) => sport !== 'other').map((sport) => ({ type: 'activity' as const, sport, ownActivity: null })),
]

// How many of your own activities show at first; the rest are a tap away, as in OtherActivities
const OWN_SHOWN = 4

const keyOf = (as: TrainedAs) => (as ? `${as.type}-${as.sport}-${as.ownActivity?.id}` : 'else')

// "I trained today", at the top of the start choices: say what you did and that's all it needs, so your
// weekly target and streak stay right. Tapping it opens the activities (on the board they're there already); today, tapping one saves it. Once
// it's saved, the same spot offers Undo and Add details. Something the day already has isn't
// saved twice: the API refuses, and this says so.
export default function TrainedChoice({ when, only, board = false, disabled, onAddDetails }: Props) {
  const { t } = useTranslation()
  const id = useId()
  const [open, setOpen] = useState(board)
  const [own, setOwn] = useState<OwnActivity[]>([])
  const [allOwn, setAllOwn] = useState(false)
  const [day, setDay] = useState(() => daysAgo(1)) // earlier only: most often it's yesterday you forgot
  const [picked, setPicked] = useState<TrainedAs | undefined>(undefined) // undefined while nothing is picked
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState<{ id: number; day: string; as: TrainedAs } | null>(null)
  const [taken, setTaken] = useState<{ sessionId: number; day: string; as: TrainedAs } | null>(null) // the day's own session
  const [error, setError] = useState<string | null>(null)
  // The id this phone gives the session. A second try after a lost answer sends the same one, so it's
  // saved once; another day or activity gets its own.
  const attempt = useRef<{ key: string; clientId: string } | null>(null)
  const savedCard = useRef<HTMLDivElement>(null)

  // The button you tapped is gone once it's saved, so the focus moves to what took its place
  useEffect(() => {
    if (saved) savedCard.current?.focus()
  }, [saved])

  // Your own activities join the list when they arrive; without them the rest still works
  useEffect(() => {
    if (!open) return
    let cancelled = false
    getOwnActivities()
      .then((list) => {
        if (!cancelled) setOwn(list)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [open])

  const nameOf = (as: TrainedAs) => (as ? kindName(as) : t('tracker.start.trained.somethingElse'))

  async function save(as: TrainedAs) {
    const chosen = when === 'now' ? localDay(new Date()) : day
    const key = `${chosen} ${keyOf(as)}`
    if (attempt.current?.key !== key) attempt.current = { key, clientId: newId() }
    setPicked(as)
    setBusy(true)
    setError(null)
    setTaken(null)
    try {
      const session = await saveTrained(attempt.current.clientId, as, when === 'now' ? undefined : chosen)
      attempt.current = null
      setSaved({ id: session.id, day: chosen, as })
      setPicked(undefined)
      sessionsChanged()
    } catch (err) {
      const sessionId = err instanceof ApiError && err.status === 409 ? err.problem?.sessionId : undefined
      if (typeof sessionId === 'number') setTaken({ sessionId, day: chosen, as })
      else setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  async function undo(id: number) {
    setBusy(true)
    setError(null)
    try {
      await deleteSession(id)
    } catch (err) {
      // 404: it's gone already, say undone on another device, which is what you wanted
      if (!(err instanceof ApiError && err.status === 404)) {
        setError(err instanceof Error ? err.message : String(err))
        setBusy(false)
        return
      }
    }
    setBusy(false)
    setSaved(null)
    sessionsChanged()
  }

  // Why it wasn't saved: that activity is logged for the day already, or the day has something on it and
  // you didn't say what you did
  function takenText(of: string, as: TrainedAs) {
    if (as) return t('tracker.start.trained.takenKind', { what: nameOf(as), day: dayLabel(of) })
    if (of === localDay(new Date())) return t('tracker.start.trained.takenToday')
    if (of === daysAgo(1)) return t('tracker.start.trained.takenYesterday')
    return t('tracker.start.trained.takenDay', { day: formatDate(of) })
  }

  const title = when === 'now' ? t('tracker.start.trained.today') : t('tracker.start.trained.earlier')
  const subtitle = when === 'now' ? t('tracker.start.trained.todayLine') : t('tracker.start.trained.earlierLine')
  const problem = error && (
    <p role="alert" className={`mt-3 ${formError}`}>
      {error}
    </p>
  )
  const alreadyThere = taken && (
    <p role="status" className="mt-3 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm leading-snug text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
      {takenText(taken.day, taken.as)}{' '}
      <Link to={`/dashboard/sessions/${taken.sessionId}`} className="font-semibold underline">
        {t('tracker.start.trained.seeIt')}
      </Link>
    </p>
  )

  const heading = board && (
    <h2 id="kit-title" className="kit-title">
      {title}
    </h2>
  )

  if (saved) {
    const words = (
      <div ref={savedCard} tabIndex={-1} role="status" className={`outline-none ${board ? 'kit-slip' : `mt-4 p-3.5 ${card}`}`}>
        <div className="flex items-center gap-3">
          {saved.as ? <SessionTypeIcon type={saved.as.type} sport={saved.as.sport} ownActivity={saved.as.ownActivity} /> : <Icon />}
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-slate-900 dark:text-white">{t('tracker.start.trained.saved', { what: saved.as ? nameOf(saved.as) : t('tracker.activity.trained'), day: dayLabel(saved.day) })}</p>
            <p className={line}>{t('tracker.start.trained.savedLine')}</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2.5">
          <button type="button" disabled={busy} onClick={() => onAddDetails(saved.day, saved.as)} className={accentButton}>
            {t('tracker.start.trained.addDetails')}
          </button>
          <button type="button" disabled={busy} onClick={() => undo(saved.id)} className={secondaryButton}>
            {busy ? t('tracker.start.trained.undoing') : t('tracker.start.trained.undo')}
          </button>
          {when === 'earlier' && (
            <button type="button" disabled={busy} onClick={() => setSaved(null)} className={quietLink}>
              {t('tracker.start.trained.anotherDay')}
            </button>
          )}
        </div>
        {problem}
      </div>
    )
    return (
      <>
        {heading}
        {words}
      </>
    )
  }

  const now = when === 'now'
  const ownShown = allOwn || own.length <= OWN_SHOWN + 1 ? own : own.slice(0, OWN_SHOWN)
  const kinds: TrainedAs[] = only
    ? KINDS.filter((kind) => only.some((one) => one.type === kind.type && (one.sport ?? null) === kind.sport))
    : [...KINDS, ...ownShown.map((activity) => ({ type: 'activity' as const, sport: 'other' as const, ownActivity: activity })), null]

  const choices = (
    <div id={`${id}-what`} className={board ? 'mt-3' : 'px-3.5 pb-3.5'}>
      {!now && (
        <div className="mb-3.5">
          <PastDayPicker
            look="pills"
            value={day}
            onChange={(date) => {
              setDay(date)
              setTaken(null)
              setError(null)
            }}
          />
        </div>
      )}
      <p id={`${id}-ask`} className="text-[13px] font-medium text-slate-900 dark:text-white">
        {now ? t('tracker.start.trained.askToday') : t('tracker.start.trained.askDay')}
      </p>
      <div role="group" aria-labelledby={`${id}-ask`} className="mt-2 flex flex-wrap gap-2">
        {kinds.map((as) => {
          const chosen = picked !== undefined && keyOf(picked) === keyOf(as)
          return (
            <button
              key={keyOf(as)}
              type="button"
              disabled={disabled || busy}
              aria-pressed={now ? undefined : chosen}
              onClick={() => {
                if (now) void save(as)
                else {
                  setPicked(as)
                  setTaken(null)
                }
              }}
              className={`inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border py-1 pr-3.5 pl-1.5 text-left text-sm font-medium transition disabled:cursor-wait ${chosen ? choiceChosen : choiceIdle}`}
            >
              {as ? (
                <SessionTypeIcon type={as.type} sport={as.sport} ownActivity={as.ownActivity} className="size-8 rounded-full" />
              ) : (
                <SessionTypeIcon type="trained" sport={null} ownActivity={null} className="size-8 rounded-full" />
              )}
              <span className="min-w-0 truncate">{now && chosen && busy ? t('tracker.start.trained.saving') : nameOf(as)}</span>
            </button>
          )
        })}
      </div>
      {!only && ownShown.length < own.length && (
        <button type="button" onClick={() => setAllOwn(true)} className={accentLink}>
          {t('tracker.activity.showAll', { count: own.length - ownShown.length })}
        </button>
      )}
      {!now && (
        <button
          type="button"
          disabled={disabled || busy || day === '' || picked === undefined}
          onClick={() => picked !== undefined && save(picked)}
          className={`mt-3.5 w-full ${accentButton}`}
        >
          {busy
            ? t('tracker.start.trained.saving')
            : day === ''
              ? t('tracker.start.trained.pickDay')
              : picked === undefined
                ? t('tracker.start.trained.pickWhat')
                : t('tracker.start.trained.save', { what: nameOf(picked), day: dayLabel(day) })}
        </button>
      )}
      {alreadyThere}
      {problem}
    </div>
  )

  if (board) {
    return (
      <>
        {heading}
        <p className="kit-hint">{subtitle}</p>
        {choices}
      </>
    )
  }
  return (
    <div className={`mt-4 ${card}`}>
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-controls={`${id}-what`}
        onClick={() => setOpen(!open)}
        className="flex min-h-16 w-full items-center gap-3 p-3 text-left disabled:cursor-wait"
      >
        <Icon />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-slate-900 dark:text-white">{title}</span>
          <span className={line}>{subtitle}</span>
        </span>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`mr-1 shrink-0 text-slate-400 transition dark:text-slate-500 ${open ? 'rotate-180' : ''}`}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && choices}
    </div>
  )
}
