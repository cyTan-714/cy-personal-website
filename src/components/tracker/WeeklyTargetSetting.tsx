import { useTranslation } from 'react-i18next'
import { stepperButton } from '../buttonStyles'

type Props = {
  value: number
  onChange: (value: number) => void
}

// The weekly target the API takes: 1 to 14 sessions a week
const MIN_TARGET = 1
const MAX_TARGET = 14

// How many sessions a week you're aiming for, with − and +. Settings and the first-time setup share it.
export default function WeeklyTargetSetting({ value, onChange }: Props) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <p id="weekly-target-label" className="font-medium text-slate-900 dark:text-white">
          {t('tracker.settings.weeklyTarget')}
        </p>
        <p id="weekly-target-hint" className="text-sm text-slate-500 dark:text-slate-400">
          {t('tracker.settings.weeklyTargetHint')}
        </p>
      </div>
      <div role="group" aria-labelledby="weekly-target-label" aria-describedby="weekly-target-hint" className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          aria-label={t('tracker.settings.fewerSessions')}
          disabled={value <= MIN_TARGET}
          onClick={() => onChange(value - 1)}
          className={stepperButton}
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M5 12h14" />
          </svg>
        </button>
        <span aria-live="polite" className="min-w-24 text-center font-display text-base font-semibold text-slate-900 tabular-nums dark:text-white">
          {t('tracker.settings.sessionsAWeek', { count: value })}
        </span>
        <button
          type="button"
          aria-label={t('tracker.settings.moreSessions')}
          disabled={value >= MAX_TARGET}
          onClick={() => onChange(value + 1)}
          className={stepperButton}
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M5 12h14" />
            <path d="M12 5v14" />
          </svg>
        </button>
      </div>
    </div>
  )
}
