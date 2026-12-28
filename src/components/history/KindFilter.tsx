import { useTranslation } from 'react-i18next'
import type { SessionKind } from '../../lib/tracker'

export type Filter = 'all' | SessionKind

type Props = {
  filters: Filter[]
  chosen: Filter
  onChoose: (filter: Filter) => void
}

// All and the kinds you've logged, in one row that scrolls sideways on a narrow phone rather than wrapping onto a
// second line. On phones (dark and light) the row is pressed into the page, and the chosen kind glows. On tablets it's in
// the accent.
export default function KindFilter({ filters, chosen, onChoose }: Props) {
  const { t } = useTranslation()
  return (
    <div
      role="group"
      aria-label={t('tracker.sessions.show')}
      className="phone-inset -mx-4 flex gap-2 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:px-0 max-sm:mx-0 max-sm:gap-0.5 max-sm:rounded-full max-sm:p-1"
    >
      {filters.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={chosen === option}
          onClick={() => onChoose(option)}
          className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm whitespace-nowrap transition ${
            chosen === option
              ? 'border-slate-900 bg-slate-900 font-semibold text-white dark:border-white dark:bg-white dark:text-slate-900 max-sm:border-transparent max-sm:bg-accent-600 max-sm:dark:bg-accent-400 max-sm:dark:text-slate-950 sm:max-lg:border-transparent sm:max-lg:bg-accent-700 sm:max-lg:dark:border-transparent sm:max-lg:dark:bg-accent-400 sm:max-lg:dark:text-slate-950 phone-glow'
              : 'border-slate-200 bg-white font-medium text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 max-sm:border-transparent max-sm:bg-transparent max-sm:dark:border-transparent max-sm:dark:bg-transparent max-sm:dark:text-slate-400'
          }`}
        >
          {t(`tracker.sessions.filter.${option}`)}
        </button>
      ))}
    </div>
  )
}
