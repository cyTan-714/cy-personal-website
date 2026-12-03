import { useTranslation } from 'react-i18next'

export type RankedRow = {
  label: string
  value: number
}

type Props = {
  rows: RankedRow[] // already in order, biggest first
  emptyText?: string
}

// A ranked list: each row has a name and its number, with a bar under the name sized
// against the biggest row. The number is printed, so the bar is only a picture of it
// and screen readers skip it (aria-hidden).
export default function RankedBars({ rows, emptyText = '' }: Props) {
  const { i18n } = useTranslation()

  if (rows.length === 0) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">{emptyText}</p>
  }

  const biggest = Math.max(...rows.map((row) => row.value))

  return (
    <ol className="space-y-3.5">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="flex items-baseline justify-between gap-4 text-sm">
            {/* truncate cuts a long name short with "…"; title shows all of it on hover */}
            <span className="truncate" title={row.label}>
              {row.label}
            </span>
            <span className="font-medium text-slate-900 tabular-nums dark:text-white">
              {row.value.toLocaleString(i18n.language)}
            </span>
          </div>
          {/* Square where it starts, rounded where it ends. Nothing at all for 0. */}
          <div
            aria-hidden="true"
            className="mt-1.5 h-2 rounded-r-sm bg-accent-600"
            style={{
              width: biggest > 0 ? `${(row.value / biggest) * 100}%` : 0,
              minWidth: row.value > 0 ? 4 : 0,
            }}
          />
        </li>
      ))}
    </ol>
  )
}
