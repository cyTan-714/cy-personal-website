type Props = {
  on: boolean
  onChange: (on: boolean) => void
  labelledBy: string // the id of the text that names it
  describedBy?: string // the id of the text under the name
  disabled?: boolean
}

// An on/off switch, 44 px tall to tap. role="switch" tells screen readers it's a switch, and
// aria-checked says whether it's on.
export default function Switch({ on, onChange, labelledBy, describedBy, disabled = false }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className="inline-flex h-11 w-16 shrink-0 items-center justify-center rounded-full disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span className={`relative block h-8 w-13 rounded-full transition ${on ? 'bg-accent-700 dark:bg-accent-400' : 'bg-slate-300 dark:bg-slate-700'}`}>
        <span className={`absolute top-1 left-1 size-6 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  )
}
