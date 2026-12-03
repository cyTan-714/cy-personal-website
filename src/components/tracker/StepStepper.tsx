import { useTranslation } from 'react-i18next'
import { formatKg, nextStepSize } from '../../lib/tracker'

type Props = {
  label: string // what the step is for, like "Barbell", read out with the buttons
  value: number
  onChange: (value: number) => void
}

const stepButton =
  'inline-flex size-11 items-center justify-center rounded-xl bg-slate-100 text-slate-900 transition hover:bg-slate-200 disabled:pointer-events-none disabled:opacity-30 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700'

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
        className={stepButton}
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
        className={stepButton}
      >
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M5 12h14" />
          <path d="M12 5v14" />
        </svg>
      </button>
    </div>
  )
}
