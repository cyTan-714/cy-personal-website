import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { stepperButton } from '../../buttonStyles'
import { smallLabel } from '../UnitField'

type Props = {
  name: string // read out with the buttons: "Laps: more"
  label?: ReactNode // shown above it, when it's more than the name
  value: string // as typed; empty when it wasn't counted
  max: number
  step?: number // what − and + change it by
  first: number // where + starts from an empty field
  onChange: (value: string) => void
}

// A count with − and + either side, like laps or rounds. The number is a field too, so 40 laps is one
// edit instead of many taps. Going below 1 empties it, as you don't have to know it.
export default function CountStepper({ name, label, value, max, step = 1, first, onChange }: Props) {
  const { t } = useTranslation()
  const id = useId()
  const number = /^\d+$/.test(value) ? Number(value) : null

  function change(direction: 1 | -1) {
    if (number === null) onChange(String(first))
    else {
      const next = Math.min(max, number + direction * step)
      onChange(next < 1 ? '' : String(next))
    }
  }

  return (
    <div className="min-w-0">
      <label htmlFor={id} className={smallLabel}>
        {label ?? name}
      </label>
      <div className="mt-1 flex max-w-56 items-center gap-1">
        <button type="button" aria-label={t('tracker.activity.less', { name })} disabled={number === null} onClick={() => change(-1)} className={`${stepperButton} shrink-0`}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M5 12h14" />
          </svg>
        </button>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={String(max).length}
          placeholder="–"
          value={value}
          onFocus={(event) => event.target.select()}
          onChange={(event) => onChange(event.target.value.replace(/[^\d]/g, ''))}
          className="h-11 w-full min-w-0 rounded-lg bg-transparent text-center font-display text-2xl font-semibold text-slate-900 tabular-nums placeholder:text-slate-400 hover:bg-slate-900/5 dark:text-white dark:placeholder:text-slate-500 dark:hover:bg-white/5"
        />
        <button
          type="button"
          aria-label={t('tracker.activity.more', { name })}
          disabled={number !== null && number >= max}
          onClick={() => change(1)}
          className={`${stepperButton} shrink-0`}
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M5 12h14" />
            <path d="M12 5v14" />
          </svg>
        </button>
      </div>
    </div>
  )
}
