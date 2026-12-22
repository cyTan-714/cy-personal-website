import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { Dashboard } from '../../lib/tracker'
import ActivityGrid from './ActivityGrid'
import DashTile from './DashTile'

type Props = {
  activity: Dashboard['activity']
  today: string // today in Malaysia, like "2026-12-03"
  aside?: ReactNode // beside the title instead of the session count, as on members' pages
  className?: string // where it sits on Home
}

// A year of training in a dashboard tile, with how many sessions there were beside the title
export default function ActivityTile({ activity, today, aside, className }: Props) {
  const { t } = useTranslation()

  return (
    <DashTile
      className={className}
      title={t('tracker.dashboard.activity')}
      aside={
        aside ?? (
          <p className="text-right leading-tight">
            <strong className="font-display block text-[1.6rem] leading-none font-bold tracking-tight text-slate-900 dark:text-white">
              {t('tracker.dashboard.sessionCount', { count: activity.sessions })}
            </strong>
            <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{t('tracker.dashboard.inLastYear')}</span>
          </p>
        )
      }
    >
      <ActivityGrid activity={activity} today={today} />
    </DashTile>
  )
}
