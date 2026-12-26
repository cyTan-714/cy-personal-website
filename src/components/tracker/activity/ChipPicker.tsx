import { useId, type ReactNode } from 'react'
import { choiceChosen, choiceIdle } from '../../buttonStyles'
import { smallLabel } from '../UnitField'

type Props<T extends string> = {
  label: ReactNode
  options: readonly { value: T; label: string }[]
  chosen: readonly T[]
  onToggle: (value: T) => void // the parent decides whether one or several can be chosen
}

// Choices as round chips that wrap onto as many lines as they need: strokes, what you trained, a
// yoga style
export default function ChipPicker<T extends string>({ label, options, chosen, onToggle }: Props<T>) {
  const id = useId()
  return (
    <div role="group" aria-labelledby={id}>
      <p id={id} className={smallLabel}>
        {label}
      </p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={chosen.includes(option.value)}
            onClick={() => onToggle(option.value)}
            className={`inline-flex min-h-11 items-center rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition ${
              chosen.includes(option.value) ? choiceChosen : choiceIdle
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
