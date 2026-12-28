import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { monthName, monthOf } from '../../lib/sessionSearch'
import type { MonthCount } from '../../lib/tracker'
import Dialog from '../Dialog'

type Props = {
  months: MonthCount[] // newest first, at least one
  current: string // the month the list starts at now
  text: string // what you're searching for: then only those sessions are counted
  onPick: (month: string) => void
  onClose: () => void
}

const yearOf = (month: string) => Number(month.slice(0, 4))

// "Go to a month" (Part 145): a year of months, each with how many sessions it has. For when you remember when it
// was, but not what it was called.
export default function MonthSheet({ months, current, text, onPick, onClose }: Props) {
  const { t } = useTranslation()
  const [year, setYear] = useState(yearOf(current))
  const counts = new Map(months.map(({ month, count }) => [month, count]))
  const newest = yearOf(months[0].month)
  const oldest = yearOf(months[months.length - 1].month)

  return (
    <Dialog wood sheet rise closeOnBackdrop title={t('tracker.sessions.goToMonth')} onClose={onClose}>
      {text && <p className="-mt-4 mb-4 truncate text-sm text-(--sign-ink-2)">{t('tracker.sessions.with', { text })}</p>}
      <div className="-mt-3 flex items-center justify-center gap-3">
        <YearButton label={t('tracker.sessions.yearBefore')} path="m14.5 6-6 6 6 6" disabled={year <= oldest} onClick={() => setYear(year - 1)} />
        <p aria-live="polite" className="w-18 text-center font-world text-xl font-extrabold">
          {year}
        </p>
        <YearButton label={t('tracker.sessions.yearAfter')} path="m9.5 6 6 6-6 6" disabled={year >= newest} onClick={() => setYear(year + 1)} />
      </div>
      <ul className="mt-2 grid grid-cols-3 gap-2 pb-2">
        {Array.from({ length: 12 }, (_, index) => monthOf(year, index)).map((month) => {
          const count = counts.get(month) ?? 0
          return (
            <li key={month}>
              <button type="button" disabled={count === 0} aria-current={month === current || undefined} onClick={() => onPick(month)} className="month-tile">
                <b>{monthName(month, { month: 'short' })}</b>
                {count === 0 ? t('tracker.sessions.none') : t('tracker.sessions.monthCount', { count })}
              </button>
            </li>
          )
        })}
      </ul>
    </Dialog>
  )
}

function YearButton({ label, path, disabled, onClick }: { label: string; path: string; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} disabled={disabled} onClick={onClick} className="flex size-11 items-center justify-center rounded-full disabled:opacity-30">
      <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round">
        <path d={path} />
      </svg>
    </button>
  )
}
