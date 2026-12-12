type Props<T extends string> = {
  label: string // what the group is, for screen readers
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  disabled?: boolean
}

// Two or three choices side by side in a grey track, the chosen one raised in white: Now or Done
// earlier, From a file or By hand, Run or Hike
export default function SegmentPicker<T extends string>({ label, options, value, onChange, disabled = false }: Props<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="grid gap-1 rounded-[14px] bg-slate-100 p-1 dark:bg-slate-800"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          disabled={disabled}
          onClick={() => onChange(option.value)}
          className={`min-h-11 rounded-[10px] text-sm transition disabled:cursor-not-allowed ${
            value === option.value
              ? 'bg-white font-semibold text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white'
              : 'font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
