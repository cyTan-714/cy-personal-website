import { useTranslation } from 'react-i18next'
import { formatKg, nextStepSize } from '../../lib/tracker'
import { stepperButton } from '../buttonStyles'

type Props = {
  label: string // what the step is for, like "Barbell", read out with the buttons
  value: number
  onChange: (value: number) => void
}

// A weight step with − and + buttons either side, going through the sizes in STEP_SIZES
export default function StepStepper({ label, value, onChange }: Props) {
  const { t } = useTranslation()
  const smaller = nextStepSize(value, -1)
  const bigger = nextStepSize(value, 1)

  return (
    <div role="group" aria-label={label} className="flex shrink-0 items-center gap-1">
      <button
        type="button"
        aria-label={t('tracker.step.smaller', { name: label })}
        disabled={smaller === null}
        onClick={() => smaller !== null && onChange(smaller)}
        className={stepperButton}
      >
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M5 12h14" />
        </svg>
      </button>
      <span aria-live="polite" className="min-w-18 text-center font-display text-base font-semibold text-slate-900 tabular-nums dark:text-white">
        {t('tracker.stepValue', { value: formatKg(value) })}
      </span>
      <button
        type="button"
        aria-label={t('tracker.step.bigger', { name: label })}
        disabled={bigger === null}
        onClick={() => bigger !== null && onChange(bigger)}
        className={stepperButton}
      >
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M5 12h14" />
          <path d="M12 5v14" />
        </svg>
      </button>
    </div>
  )
}
