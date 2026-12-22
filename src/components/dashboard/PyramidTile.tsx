import { useTranslation } from 'react-i18next'
import type { GradePyramid } from '../../lib/tracker'
import DashTile from './DashTile'
import PyramidBars, { PyramidRange } from './PyramidBars'

type Props = {
  pyramid: GradePyramid | null // null when there are no sends in the last 90 days
  className?: string
  emptyText?: string // what to say when there are none; the dashboard's own text asks you to log a session
}

// The grade pyramid in a dashboard tile
export default function PyramidTile({ pyramid, className, emptyText }: Props) {
  const { t } = useTranslation()

  return (
    <DashTile title={t('tracker.dashboard.pyramid')} aside={pyramid && <PyramidRange pyramid={pyramid} />} className={className}>
      {pyramid ? <PyramidBars pyramid={pyramid} /> : <p className="text-sm leading-relaxed">{emptyText ?? t('tracker.dashboard.noPyramid')}</p>}
    </DashTile>
  )
}
