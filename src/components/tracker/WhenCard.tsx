import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { readPastTimes, today, type PastTimes } from '../../lib/pendingSession'
import { formError } from '../formStyles'
import { plainTile } from '../layoutStyles'
import PastDayPicker from './PastDayPicker'
import { bigAccentButton } from './trackerStyles'

type Props = {
  past: PastTimes | null // the day, time and length kept in the session
  set: boolean // the time has been set once, so the sets or problems are on screen below
  busyText: string // shown while onFirstSet runs, such as loading last time's sets
  // Next, the first time. If it throws (say, the server can't be reached), the card shows why.
  onFirstSet: (times: PastTimes, startedAt: string, endedAt: string | null) => Promise<void> | void
  onChange: (times: PastTimes) => void // after that, every change as you make it
}

const field =
  'mt-1 h-11 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-2.5 text-[15px] text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white'

// When a session you're adding afterwards happened: the day (one tap for the last few days), the
// start time and, if you remember it, the length. The first time it has a Next button, which fills
// in the sets; after that it stays open and changes count as you make them, so fixing the day is
// one tap, with no Change button to find. The gym and bouldering screens share it.
export default function WhenCard({ past, set, busyText, onFirstSet, onChange }: Props) {
  const { t } = useTranslation()
  const id = useId()
  // As you type them. Before Next they only live here; after it, they go to the session too.
  const [times, setTimes] = useState<PastTimes>(() => past ?? { date: today(), time: '', minutes: '' })
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  function change(next: PastTimes) {
    setTimes(next)
    if (!set) return
    // Checked as you go, so a wrong time shows at once; the wrap-up checks it again before saving
    const result = readPastTimes(next, Date.now())
    setProblem(result.ok ? null : result.problem)
    onChange(next)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = readPastTimes(times, Date.now())
    if (!result.ok) {
      setProblem(result.problem)
      return
    }
    setProblem(null)
    setBusy(true)
    try {
      await onFirstSet(times, result.startedAt, result.endedAt)
    } catch (err) {
      setProblem(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-labelledby={`${id}-title`} className={`${plainTile} mt-3 p-3.5 sm:mt-6`}>
      <h2 id={`${id}-title`} className="mb-2 font-sans text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">
        {t('tracker.log.when')}
      </h2>
      <PastDayPicker look="pills" value={times.date} onChange={(date) => change({ ...times, date })} />
      <div className="mt-2.5 grid grid-cols-2 gap-2.5">
        <div>
          <label htmlFor={`${id}-time`} className="block text-[13px] font-medium text-slate-900 dark:text-white">
            {t('tracker.log.started')}
          </label>
          <input
            id={`${id}-time`}
            type="time"
            required
            value={times.time}
            onChange={(event) => change({ ...times, time: event.target.value })}
            className={field}
          />
        </div>
        <div>
          <label htmlFor={`${id}-minutes`} className="block text-[13px] font-medium text-slate-900 dark:text-white">
            {t('tracker.log.length')} <span className="font-normal text-slate-500 dark:text-slate-400">{t('tracker.log.optional')}</span>
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id={`${id}-minutes`}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="–"
              value={times.minutes}
              onChange={(event) => change({ ...times, minutes: event.target.value })}
              className={field}
            />
            <span className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('tracker.log.min')}</span>
          </div>
        </div>
      </div>

      {problem && (
        <p role="alert" className={`${formError} mt-2`}>
          {problem}
        </p>
      )}
      {busy && (
        <p aria-live="polite" className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {busyText}
        </p>
      )}
      {!set && (
        <button type="submit" disabled={busy} className={`${bigAccentButton} mt-3`}>
          {t('tracker.log.next')}
        </button>
      )}
    </form>
  )
}
