import type { SessionListItem } from '../../lib/tracker'
import type { WorkoutCover } from '../../lib/workoutCovers'
import CoverArt from './CoverArt'
import RouteOutline from './RouteOutline'
import TypeGlyph from './TypeGlyph'

type Props = {
  session: SessionListItem
  cover: WorkoutCover | null // the gym session's workout cover, if it has one
  className?: string // when it shows
}

// The picture at the start of a session's row in the dark phone look (Part 94), pressed into the tile:
// a gym session's workout cover (or a dumbbell), a run's or hike's route in the accent, or the hardest
// boulder sent as a grade chip. Only a picture: the row's text says what the session is, so screen
// readers skip it.
export default function SessionPicture({ session, cover, className = '' }: Props) {
  let content
  if (session.type === 'gym') {
    content = cover ? (
      <CoverArt cover={cover} className="size-full" />
    ) : (
      <span className="text-accent-400">
        <TypeGlyph type="gym" size={24} />
      </span>
    )
  } else if ((session.type === 'run' || session.type === 'hike') && session.routeOutline && session.routeOutline.length > 0) {
    content = <RouteOutline pieces={session.routeOutline} type={session.type} width={52} height={52} strokeWidth={2.5} className="phone-route size-full" />
  } else if (session.type === 'bouldering' && session.hardestSend) {
    // BUMP's dots show as their number, "Alien" as A; V and Font grades as they are (V5, 6A+)
    const grade = session.gradeSystem === 'bumpDots' ? (session.hardestSend === 'Alien' ? 'A' : session.hardestSend) : session.hardestSend
    content = (
      <span className="flex size-9 items-center justify-center rounded-full bg-amber-400 font-display text-sm font-bold text-slate-950 shadow-[0_0_14px] shadow-amber-400/50">
        {grade}
      </span>
    )
  } else {
    content = (
      <span className="text-accent-400">
        <TypeGlyph type={session.type} size={24} />
      </span>
    )
  }
  return (
    <span aria-hidden="true" className={`phone-inset size-14 shrink-0 items-center justify-center overflow-hidden rounded-[18px] ${className}`}>
      {content}
    </span>
  )
}
