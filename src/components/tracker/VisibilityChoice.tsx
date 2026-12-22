import { useTranslation } from 'react-i18next'
import { VISIBILITIES, isOnFoot, type SessionType, type Visibility } from '../../lib/tracker'

type Props = {
  labelledBy: string // the id of the heading that says what this picks
  value: Visibility
  disabled?: boolean
  type?: SessionType // a run, a hike or another sport says what Public shows for it; without one, the gym's and bouldering's words
  onChange: (value: Visibility) => void
}

// Only me, Community, Public summary or Public: two by two on a phone, side by side from sm up, with
// the hint for the chosen one under them
export default function VisibilityChoice({ labelledBy, value, disabled, type, onChange }: Props) {
  const { t } = useTranslation()
  const hint =
    value === 'public' && type && isOnFoot(type)
      ? t('tracker.foot.publicHint')
      : value === 'public' && type === 'activity'
        ? t('tracker.activity.publicHint')
        : t(`tracker.visibilityHint.${value}`)
  return (
    <>
      <div role="group" aria-labelledby={labelledBy} className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 sm:grid-cols-4 dark:bg-slate-950">
        {VISIBILITIES.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={value === option}
            disabled={disabled}
            onClick={() => onChange(option)}
            className={`min-h-11 rounded-lg text-sm font-semibold transition disabled:cursor-wait ${
              value === option
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {t(`tracker.visibility.${option}`)}
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{hint}</p>
    </>
  )
}
