import { useState, type CSSProperties } from 'react'
import { MAX_WEIGHT, MIN_WEIGHT, formatWeight } from '../../lib/tracker'

type Props = {
  value: number | null // the weight the knob points at, or null to leave the knob where it is
  onPick: (kg: number) => void
  style: CSSProperties
}

// Where an empty slider rests, so it opens somewhere useful instead of at 20 kg. It doesn't pick it.
const RESTING_KG = 65

const clamp = (kg: number) => Math.min(MAX_WEIGHT - 1, Math.max(MIN_WEIGHT + 1, kg))

// The scale's slider: 1 kg either side of a whole number, 0.1 kg at a time. Let go near an end, or go past it with the
// buttons or by typing, and the numbers under it move along. Screen readers skip it: the number and its − and +
// do the same job.
export default function WeightSlider({ value, onPick, style }: Props) {
  const [shown, setShown] = useState(value ?? RESTING_KG)
  const [middle, setMiddle] = useState(() => clamp(Math.round(value ?? RESTING_KG)))
  const [holding, setHolding] = useState(false)

  if (value !== null && value !== shown) setShown(value)
  // Never while a finger is on it: the knob would jump away from under it
  const next = clamp(Math.round(shown))
  if (!holding && next !== middle && Math.abs(shown - middle) > 0.95) setMiddle(next)

  const share = Math.min(1, Math.max(0, (shown - middle + 1) / 2))
  return (
    <div aria-hidden="true" className="weigh-slider" style={{ ...style, '--share': share } as CSSProperties}>
      <input
        type="range"
        tabIndex={-1}
        min={middle - 1}
        max={middle + 1}
        step={0.1}
        value={Math.min(middle + 1, Math.max(middle - 1, shown))}
        onPointerDown={() => setHolding(true)}
        onPointerUp={() => setHolding(false)}
        onPointerCancel={() => setHolding(false)}
        onChange={(event) => onPick(Math.round(Number(event.target.value) * 10) / 10)}
      />
      <span className="weigh-ticks">
        {Array.from({ length: 9 }, (_, index) => (
          <i key={index} />
        ))}
      </span>
      <span className="weigh-kgs">
        {[middle - 1, middle, middle + 1].map((kg) => (
          <b key={kg}>{formatWeight(kg)}</b>
        ))}
      </span>
    </div>
  )
}
