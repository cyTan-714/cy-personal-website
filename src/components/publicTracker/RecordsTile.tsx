import { useTranslation } from 'react-i18next'
import type { PublicLift, PublicSend } from '../../lib/publicTracker'
import DashTile from '../dashboard/DashTile'
import RecordsList from './RecordsList'

type Props = {
  lifts: PublicLift[] // bench press, squat and deadlift, the ones that have a set
  hardestSend: PublicSend | null
}

// The records in a tile, on members' pages
export default function RecordsTile({ lifts, hardestSend }: Props) {
  const { t } = useTranslation()

  return (
    <DashTile title={t('tracker.dashboard.records')}>
      <RecordsList lifts={lifts} hardestSend={hardestSend} />
    </DashTile>
  )
}
