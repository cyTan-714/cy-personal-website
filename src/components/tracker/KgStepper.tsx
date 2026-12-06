import type { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { MAX_WEIGHT, MIN_WEIGHT, formatKg, formatWeight, readWeight } from '../../lib/tracker'
import WeightRuler from './WeightRuler'

type Props = {
  id: string
  label: string // what the number is, read out with the field: "Weight on Thu, Dec 3, in kg"
  value: string // as typed
  step: number // what − and + change it by: 0.1 kg for a weigh-in, 0.5 kg for a goal
  start?: number // where − and + start from while the field is empty, like your latest weigh-in
  invalid?: boolean
  describedBy?: string
  inputRef?: Ref<HTMLInputElement>
  onChange: (value: string) => void
}

const bigStepButton =
  'inline-flex size-13 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-900 transition hover:bg-slate-200 disabled:pointer-events-none disabled:opacity-30 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700'

// A body weight in big numbers, with − and + either side and a ruler to scroll under it (every 0.1 kg).
// You can also type it. The weight page and the goal page share it.
export default function KgStepper({ id, label, value, step, start, invalid, describedBy, inputRef, onChange }: Props) {
  const { t } = useTranslation()
  const current = readWeight(value) ?? start ?? null

  // One step up or down, landing on a whole step: with 0.5 kg steps, 61.4 goes up to 62.0
  function bump(direction: 1 | -1) {
    if (current === null) return
    const next = Math.round((current + direction * step) / step) * step
    onChange(formatWeight(Math.min(MAX_WEIGHT, Math.max(MIN_WEIGHT, next))))
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label={t('tracker.weight.down', { value: formatKg(step) })}
          disabled={current === null || current <= MIN_WEIGHT}
          onClick={() => bump(-1)}
          className={bigStepButton}
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M5 12h14" />
          </svg>
        </button>
        <div className="flex min-w-0 items-baseline justify-center gap-1.5">
          <input
            id={id}
            ref={inputRef}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            aria-label={label}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            value={value}
            placeholder="0.0"
            onChange={(event) => onChange(event.target.value)}
            className="w-[4.5ch] min-w-0 rounded-xl bg-transparent text-center font-display text-5xl font-bold tracking-tight text-slate-900 tabular-nums placeholder:text-slate-300 hover:bg-slate-50 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-red-600 dark:text-white dark:placeholder:text-slate-600 dark:hover:bg-slate-800/60 dark:aria-[invalid=true]:ring-red-400"
          />
          <span aria-hidden="true" className="text-lg font-semibold text-slate-700 dark:text-slate-300">
            kg
          </span>
        </div>
        <button
          type="button"
          aria-label={t('tracker.weight.up', { value: formatKg(step) })}
          disabled={current === null || current >= MAX_WEIGHT}
          onClick={() => bump(1)}
          className={bigStepButton}
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M5 12h14" />
            <path d="M12 5v14" />
          </svg>
        </button>
      </div>
      {/* While a number is half typed ("6" on the way to "65"), the ruler waits instead of jumping */}
      <WeightRuler value={readWeight(value) ?? (value.trim() === '' ? (start ?? null) : null)} onPick={(kg) => onChange(formatWeight(kg))} />
    </div>
  )
}
