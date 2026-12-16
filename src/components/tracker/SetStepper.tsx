import { stepperButton } from '../buttonStyles'

type Props = {
  id: string
  label: string // shown above it: "kg" or "Reps"
  fieldLabel: string // read out with the field: "Set 3 weight in kg"
  value: string // as typed
  inputMode: 'decimal' | 'numeric'
  invalid: boolean
  downLabel: string // read out for −: "2.5 kg less"
  upLabel: string
  canDown: boolean
  canUp: boolean
  onStep: (direction: 1 | -1) => void
  onType: (value: string) => void
}

// One number of a set (its weight or its reps) with − and + either side. The number is a field too,
// so a big jump is one edit instead of many taps; tapping it selects what's there to type over.
export default function SetStepper(props: Props) {
  const { id, label, fieldLabel, value, inputMode, invalid, downLabel, upLabel, canDown, canUp, onStep, onType } = props
  const labelId = `${id}-label`

  return (
    <div className="min-w-0">
      <p id={labelId} className="text-[11px] font-semibold tracking-wider text-slate-600 uppercase dark:text-slate-300">
        {label}
      </p>
      <div role="group" aria-labelledby={labelId} className="phone-inset mt-1 flex items-center gap-1 rounded-2xl bg-white p-1 dark:bg-slate-900">
        <button type="button" aria-label={downLabel} disabled={!canDown} onClick={() => onStep(-1)} className={stepperButton}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M5 12h14" />
          </svg>
        </button>
        <input
          id={id}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          aria-label={fieldLabel}
          aria-invalid={invalid}
          value={value}
          placeholder="0"
          onFocus={(event) => event.target.select()}
          onChange={(event) => onType(event.target.value)}
          className="h-11 w-full min-w-0 rounded-lg bg-transparent text-center font-display text-[26px] font-semibold text-slate-900 tabular-nums placeholder:text-slate-400 hover:bg-slate-50 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-red-600 dark:text-white dark:placeholder:text-slate-500 dark:hover:bg-slate-800 dark:aria-[invalid=true]:ring-red-400"
        />
        <button type="button" aria-label={upLabel} disabled={!canUp} onClick={() => onStep(1)} className={stepperButton}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M5 12h14" />
            <path d="M12 5v14" />
          </svg>
        </button>
      </div>
    </div>
  )
}
