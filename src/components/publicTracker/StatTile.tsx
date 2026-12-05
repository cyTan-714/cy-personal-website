import { tile } from '../layoutStyles'

type Props = {
  label: string
  value: string
  unit?: string // small, beside the value
  note?: string // smaller still, under it
  compact?: boolean // a smaller value and less padding on phones, for words like "BUMP dots" in half a phone's width
}

// One headline number (or a word or two) with its label, for the tiles at the top of the public pages.
// It goes inside a <dl>.
export default function StatTile({ label, value, unit, note, compact = false }: Props) {
  return (
    <div className={`${tile} ${compact ? 'p-4 sm:p-5' : 'p-5'}`}>
      <dt className="text-sm text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="mt-1">
        <span className="flex flex-wrap items-baseline gap-x-1.5">
          <span className={`font-display font-semibold tracking-tight text-slate-900 dark:text-white ${compact ? 'text-2xl' : 'text-3xl'}`}>
            {value}
          </span>
          {unit && <span className="text-sm text-slate-500 dark:text-slate-400">{unit}</span>}
        </span>
        {note && <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{note}</span>}
      </dd>
    </div>
  )
}
