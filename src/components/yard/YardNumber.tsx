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

// One number of a set (its weight or its reps), big, with − and + under it. The number is a field too, so a big jump is
// one edit instead of many taps; tapping it selects what's there to type over.
export default function YardNumber(props: Props) {
  const { id, label, fieldLabel, value, inputMode, invalid, downLabel, upLabel, canDown, canUp, onStep, onType } = props
  const labelId = `${id}-label`

  return (
    <div role="group" aria-labelledby={labelId} className="yard-number">
      <p id={labelId}>{label}</p>
      <input
        id={id}
        type="text"
        inputMode={inputMode}
        autoComplete="off"
        aria-label={fieldLabel}
        aria-invalid={invalid}
        value={value}
        placeholder="0"
        data-long={value.length > 4 || undefined}
        onFocus={(event) => event.target.select()}
        onChange={(event) => onType(event.target.value)}
      />
      <div>
        <button type="button" aria-label={downLabel} disabled={!canDown} onClick={() => onStep(-1)}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
            <path d="M5 12h14" />
          </svg>
        </button>
        <button type="button" aria-label={upLabel} disabled={!canUp} onClick={() => onStep(1)}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
            <path d="M5 12h14" />
            <path d="M12 5v14" />
          </svg>
        </button>
      </div>
    </div>
  )
}
