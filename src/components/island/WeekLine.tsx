import { useTranslation } from 'react-i18next'
import { formatDate, type Dashboard } from '../../lib/tracker'
import { weekLine } from '../../lib/weekLine'

// "Week 53 · Monday", and your week in a sentence
export default function WeekLine({ dashboard }: { dashboard: Dashboard }) {
  const { t } = useTranslation()
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold tracking-[0.08em] text-accent-700 uppercase dark:text-accent-400">
        {t('tracker.dashboard.weekEyebrow', { week: dashboard.thisWeek.week, weekday: formatDate(dashboard.today, { weekday: 'long' }) })}
      </p>
      <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-400">{weekLine(t, dashboard, 'home')}</p>
    </div>
  )
}
