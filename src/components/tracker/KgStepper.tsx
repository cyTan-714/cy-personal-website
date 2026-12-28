import { useTranslation } from 'react-i18next'
import { MAX_WEIGHT, MIN_WEIGHT, formatKg, formatWeight, readWeight } from '../../lib/tracker'

type Props = {
  id: string
  label: string // what the number is, read out with the field: "Target weight"
  value: string // as typed
  step: number // what − and + change it by, in kg
  start: number // where − and + start from while the field is empty, like your latest weigh-in
  invalid: boolean
  describedBy: string
  onChange: (value: string) => void
}

// A body weight in big numbers, with − and + either side. You can also type it.
export default function KgStepper({ id, label, value, step, start, invalid, describedBy, onChange }: Props) {
  const { t } = useTranslation()
  const current = readWeight(value) ?? start

  // One step up or down, landing on a whole step: with 0.5 kg steps, 61.4 goes up to 62.0
  function bump(direction: 1 | -1) {
    const next = Math.round((current + direction * step) / step) * step
    onChange(formatWeight(Math.min(MAX_WEIGHT, Math.max(MIN_WEIGHT, next))))
  }

  return (
    <div className="goal-stepper">
      <button type="button" aria-label={t('tracker.weight.down', { value: formatKg(step) })} disabled={current <= MIN_WEIGHT} onClick={() => bump(-1)}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round">
          <path d="M5 12h14" />
        </svg>
      </button>
      <div>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          aria-label={label}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          value={value}
          placeholder="0.0"
          onChange={(event) => onChange(event.target.value)}
          // as wide as its number, so "kg" stays right beside it
          style={{ width: `${Math.max(3, value.replace(/\D/g, '').length) * 0.57 + 0.24}em` }}
        />
        <span aria-hidden="true">kg</span>
      </div>
      <button type="button" aria-label={t('tracker.weight.up', { value: formatKg(step) })} disabled={current >= MAX_WEIGHT} onClick={() => bump(1)}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round">
          <path d="M5 12h14M12 5v14" />
        </svg>
      </button>
    </div>
  )
}
