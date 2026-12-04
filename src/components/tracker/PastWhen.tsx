import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { daysAgo, readPastTimes, today, type PastTimes } from '../../lib/pendingSession'
import { formatDay, formatMinutes, formatTime, minutesBetween } from '../../lib/tracker'
import { accentButton, secondaryButton } from '../buttonStyles'
import { fieldHint, fieldLabel, formError, textInput } from '../formStyles'
import { plainTile } from '../layoutStyles'
import PastDayPicker from './PastDayPicker'

type Props = {
  past: PastTimes | null // the day, time and length saved in the session
  startedAt: string | null // null until the time is set the first time
  endedAt: string | null
  editing: boolean // changing the time after it's set; the page hides the rest meanwhile
  onEditingChange: (editing: boolean) => void
  hasContent: boolean // sets or problems entered already, so the button says "Save the time"
  busyText: string // shown while onSave runs, such as loading last time's sets
  // Saves the times. If it throws, the form shows the error and stays open.
  onSave: (times: PastTimes, startedAt: string, endedAt: string | null) => Promise<void> | void
}

// "When was it?" for a session you're adding afterwards: the day, start time and length (if you
// remember it). Once set, it folds into one line with a Change button. Gym and bouldering share it.
export default function PastWhen({ past, startedAt, endedAt, editing, onEditingChange, hasContent, busyText, onSave }: Props) {
  const { t } = useTranslation()
  // The day, time and length as you type them; they only go into the session on Next
  const [times, setTimes] = useState<PastTimes>(() => past ?? { date: today(), time: '', minutes: '' })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = readPastTimes(times, Date.now())
    if (!result.ok) {
      setError(result.problem)
      return
    }
    setError(null)
    setBusy(true)
    try {
      await onSave(times, result.startedAt, result.endedAt)
      onEditingChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  function cancel() {
    setTimes(past ?? times)
    setError(null)
    onEditingChange(false)
  }

  // "Today · 7:30 AM · 52 min", "Thu, Dec 3 · 7:30 AM · …", or "… · length not recorded"
  function whenLine(start: string) {
    const date = past?.date
    const day =
      date === today() ? t('tracker.log.today') : date === daysAgo(1) ? t('tracker.log.yesterday') : formatDay(start)
    const length = endedAt ? formatMinutes(minutesBetween(start, endedAt)) : t('tracker.log.noLength')
    return `${day} · ${formatTime(start)} · ${length}`
  }

  if (startedAt !== null && !editing) {
    return (
      <div className={`${plainTile} flex max-w-2xl flex-wrap items-center justify-between gap-3 py-3 pr-3 pl-5`}>
        <p className="text-sm">
          <span className="sr-only">{t('tracker.log.whenTitle')} </span>
          <span className="font-medium text-slate-900 dark:text-white">{whenLine(startedAt)}</span>
        </p>
        <button type="button" onClick={() => onEditingChange(true)} className={secondaryButton}>
          {t('tracker.log.changeTimes')}
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} noValidate className={`${plainTile} max-w-2xl space-y-5 p-5 sm:p-6`}>
      <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{t('tracker.log.whenTitle')}</h2>
      <PastDayPicker value={times.date} onChange={(date) => setTimes({ ...times, date })} />
      <div className="grid max-w-md grid-cols-2 gap-4">
        <div>
          <label htmlFor="past-time" className={fieldLabel}>
            {t('tracker.log.started')}
          </label>
          <input
            id="past-time"
            type="time"
            required
            value={times.time}
            onChange={(event) => setTimes({ ...times, time: event.target.value })}
            className={textInput}
          />
        </div>
        <div>
          <label htmlFor="past-minutes" className={fieldLabel}>
            {t('tracker.log.took')}{' '}
            <span className="font-normal text-slate-500 dark:text-slate-400">{t('tracker.log.optional')}</span>
          </label>
          <div className="relative">
            <input
              id="past-minutes"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              aria-describedby="past-minutes-hint"
              value={times.minutes}
              onChange={(event) => setTimes({ ...times, minutes: event.target.value })}
              className={`${textInput} pr-14`}
            />
            <span aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3.5 mt-0.75 -translate-y-1/2 text-sm text-slate-500 dark:text-slate-400">
              {t('tracker.log.min')}
            </span>
          </div>
        </div>
      </div>
      <p id="past-minutes-hint" className={fieldHint}>
        {t('tracker.log.tookHint')}
      </p>

      {error && (
        <p role="alert" className={formError}>
          {error}
        </p>
      )}
      {busy && (
        <p aria-live="polite" className="text-sm text-slate-500 dark:text-slate-400">
          {busyText}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className={accentButton}>
          {hasContent ? t('tracker.log.saveTimes') : t('tracker.log.next')}
        </button>
        {editing && (
          <button type="button" onClick={cancel} className={secondaryButton}>
            {t('tracker.log.cancel')}
          </button>
        )}
      </div>
    </form>
  )
}
