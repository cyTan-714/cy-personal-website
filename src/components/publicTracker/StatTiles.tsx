import { useLogStats } from '../../hooks/useLogStats'
import type { PublicTracker } from '../../lib/publicTracker'
import StatTile from './StatTile'

type Props = {
  page: PublicTracker
}

// The four numbers at the top of a member's page
export default function StatTiles({ page }: Props) {
  const stats = useLogStats(page)

  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map(({ key, label, value, unit, note }) => (
        <StatTile key={key} label={label} value={value} unit={unit} note={note} />
      ))}
    </dl>
  )
}
