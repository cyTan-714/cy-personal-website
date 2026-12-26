import type { ActivityParts } from '../../lib/activities'
import { TRAINED_ICON, activityIcon } from '../../lib/sportIcons'
import type { SessionType } from '../../lib/tracker'
import LineIcon from './LineIcon'

// sport and ownActivity: which one, for another sport
type Props = Pick<ActivityParts, 'sport' | 'ownActivity'> & {
  type: SessionType
  size: number
}

// A session's kind as a line icon, in the colour of the text around it: a dumbbell for the gym, a
// mountain for bouldering, footprints for a run, a pine tree for a hike, another sport's own picture, and
// a tick for "I trained today"
export default function TypeGlyph({ type, size, sport, ownActivity }: Props) {
  if (type === 'activity') return <LineIcon path={activityIcon(sport ?? 'other', ownActivity)} size={size} />
  if (type === 'trained') return <LineIcon path={TRAINED_ICON} size={size} />
  if (type === 'gym') {
    return (
      <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12" />
      </svg>
    )
  }
  if (type === 'run') {
    return (
      <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z" />
        <path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z" />
        <path d="M16 17h4" />
        <path d="M4 13h4" />
      </svg>
    )
  }
  if (type === 'hike') {
    return (
      <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7H17Z" />
        <path d="M12 22v-3" />
      </svg>
    )
  }
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
    </svg>
  )
}
