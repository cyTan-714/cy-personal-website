import type { ActivityParts } from '../../lib/activities'
import type { SessionType } from '../../lib/tracker'
import TypeGlyph from './TypeGlyph'
import { SPORT_COLOURS } from './sportColours'

type Props = Pick<ActivityParts, 'sport' | 'ownActivity'> & {
  type: SessionType
  className?: string // its size, like size-10
}

// Each kind's own colour: green for the gym, amber for bouldering, blue for runs and violet for hikes. Another
// sport's comes from SPORT_COLOURS.
const COLOURS: Record<Exclude<SessionType, 'activity'>, string> = {
  gym: 'bg-accent-50 text-accent-700 dark:bg-accent-400/10 dark:text-accent-400',
  bouldering: 'bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300',
  run: 'bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-400',
  hike: 'bg-violet-50 text-violet-700 dark:bg-violet-400/10 dark:text-violet-400',
  trained: 'bg-accent-50 text-accent-700 dark:bg-accent-400/10 dark:text-accent-400',
}

// A session's kind as a small rounded square: a dumbbell for the gym, a mountain for bouldering,
// footprints for a run, a pine tree for a hike and a picture per sport, each in its own colour. Your own session lists and
// the public feed share it.
export default function SessionTypeIcon({ type, sport, ownActivity, className = 'size-10' }: Props) {
  const colour = type === 'activity' ? SPORT_COLOURS[sport ?? 'other'] : COLOURS[type]
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-xl ${className} ${colour}`}>
      <TypeGlyph type={type} sport={sport} ownActivity={ownActivity} size={20} />
    </span>
  )
}
