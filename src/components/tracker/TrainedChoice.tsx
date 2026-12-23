import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ApiError } from '../../lib/api'
import { newId } from '../../lib/newId'
import { daysAgo } from '../../lib/pendingSession'
import { sessionsChanged } from '../../lib/sessionsChanged'
import { TRAINED_ICON } from '../../lib/sportIcons'
import { dayLabel, deleteSession, formatDate, localDay, saveTrained } from '../../lib/tracker'
import { accentButton, secondaryButton } from '../buttonStyles'
import { formError } from '../formStyles'
import LineIcon from './LineIcon'
import PastDayPicker from './PastDayPicker'
import { quietLink } from './trackerStyles'

type Props = {
  when: 'now' | 'earlier' // now: one tap saves today. earlier: you pick the day first.
  disabled: boolean // something else is being started
  onAddDetails: (day: string) => void // you want to say what you did that day after all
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

// "I trained today", at the top of the start choices: one tap says you exercised, with nothing to fill
// in, so your weekly target and streak stay right. Once it's saved, the same spot offers Undo and Add
// details. A day that already has a session doesn't need it, so the API refuses and this says so.
export default function TrainedChoice({ when, disabled, onAddDetails }: Props) {
  const { t } = useTranslation()
  const [day, setDay] = useState(() => daysAgo(1)) // earlier only: most often it's yesterday you forgot
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState<{ id: number; day: string } | null>(null)
  const [taken, setTaken] = useState<{ sessionId: number; day: string } | null>(null) // the day's own session
  const [error, setError] = useState<string | null>(null)
  // The id this phone gives the session. A second try after a lost answer sends the same one, so it's
  // saved once; another day gets its own.
  const attempt = useRef<{ day: string; clientId: string } | null>(null)
  const savedCard = useRef<HTMLDivElement>(null)

  // The button you tapped is gone once it's saved, so the focus moves to what took its place
  useEffect(() => {
    if (saved) savedCard.current?.focus()
  }, [saved])

  async function save() {
    const chosen = when === 'now' ? localDay(new Date()) : day
    if (attempt.current?.day !== chosen) attempt.current = { day: chosen, clientId: newId() }
    setBusy(true)
    setError(null)
    setTaken(null)
    try {
      const session = await saveTrained(attempt.current.clientId, when === 'now' ? undefined : chosen)
      attempt.current = null
      setSaved({ id: session.id, day: chosen })
      sessionsChanged()
    } catch (err) {
      const sessionId = err instanceof ApiError && err.status === 409 ? err.problem?.sessionId : undefined
      if (typeof sessionId === 'number') setTaken({ sessionId, day: chosen })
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

  // "today" and "yesterday" have words of their own; any other day is "on Sat, Dec 19"
  function sentence(key: 'saved' | 'taken', of: string) {
    if (of === localDay(new Date())) return t(`tracker.start.trained.${key}Today`)
    if (of === daysAgo(1)) return t(`tracker.start.trained.${key}Yesterday`)
    return t(`tracker.start.trained.${key}Day`, { day: formatDate(of) })
  }

  const problem = error && (
    <p role="alert" className={`mt-3 ${formError}`}>
      {error}
    </p>
  )
  const alreadyThere = taken && (
    <p role="status" className="mt-3 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm leading-snug text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
      {sentence('taken', taken.day)}{' '}
      <Link to={`/dashboard/sessions/${taken.sessionId}`} className="font-semibold underline">
        {t('tracker.start.trained.seeIt')}
      </Link>
    </p>
  )

  if (saved) {
    return (
      <div ref={savedCard} tabIndex={-1} role="status" className={`mt-4 p-3.5 outline-none ${card}`}>
        <div className="flex items-center gap-3">
          <Icon />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-slate-900 dark:text-white">{sentence('saved', saved.day)}</p>
            <p className={line}>{t('tracker.start.trained.savedLine')}</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2.5">
          <button type="button" disabled={busy} onClick={() => onAddDetails(saved.day)} className={accentButton}>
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
  }

  if (when === 'now') {
    return (
      <div className="mt-4">
        <button
          type="button"
          disabled={disabled || busy}
          onClick={save}
          className={`flex min-h-16 w-full items-center gap-3 p-3 text-left transition hover:border-slate-300 disabled:cursor-wait dark:hover:border-slate-700 ${card}`}
        >
          <Icon />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-slate-900 dark:text-white">{t('tracker.start.trained.today')}</span>
            <span className={line}>{busy ? t('tracker.start.trained.saving') : t('tracker.start.trained.todayLine')}</span>
          </span>
        </button>
        {alreadyThere}
        {problem}
      </div>
    )
  }

  return (
    <div className={`mt-4 p-3.5 ${card}`}>
      <div className="mb-3 flex items-center gap-3">
        <Icon />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-slate-900 dark:text-white">{t('tracker.start.trained.earlier')}</p>
          <p className={line}>{t('tracker.start.trained.earlierLine')}</p>
        </div>
      </div>
      <PastDayPicker
        look="pills"
        value={day}
        onChange={(date) => {
          setDay(date)
          setTaken(null)
          setError(null)
        }}
      />
      <button type="button" disabled={disabled || busy || day === ''} onClick={save} className={`mt-3 w-full ${accentButton}`}>
        {busy ? t('tracker.start.trained.saving') : day === '' ? t('tracker.start.trained.pickDay') : t('tracker.start.trained.save', { day: dayLabel(day) })}
      </button>
      {alreadyThere}
      {problem}
    </div>
  )
}
