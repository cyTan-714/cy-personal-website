type Props = {
  items: string[]
  max?: number // show only the first `max` items, then a "+N" count
  variant?: 'default' | 'highlight'
}

// Full class names written out, so Tailwind can find them in the code.
// (Building names from pieces, like `bg-${color}-50`, would not work.)
const variantClasses = {
  default: 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 ring-slate-200 dark:ring-slate-700',
  highlight: 'bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 ring-emerald-200 dark:ring-emerald-800',
}

export default function TagList({ items, max, variant = 'default' }: Props) {
  const visible = max === undefined ? items : items.slice(0, max)
  const hiddenCount = items.length - visible.length

  // items-start keeps every tag at its own height, even when the list sits
  // somewhere that stretches it taller, like a grid cell next to a two-line label
  return (
    <ul className="flex flex-wrap items-start gap-1.5">
      {visible.map((item) => (
        <li key={item} className={`rounded-md px-2 py-0.5 text-xs ring-1 ${variantClasses[variant]}`}>
          {item}
        </li>
      ))}
      {hiddenCount > 0 && <li className="px-1 py-0.5 text-xs text-slate-500 dark:text-slate-400">+{hiddenCount}</li>}
    </ul>
  )
}
