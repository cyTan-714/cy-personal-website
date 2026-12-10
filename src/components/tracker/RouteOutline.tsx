import { outlinePath } from '../../lib/routeShape'

type Props = {
  points: readonly (readonly [number, number, ...unknown[]])[] // [latitude, longitude, ...] in order
  type: 'run' | 'hike'
  label: string // what a screen reader hears, as the line itself can't be read
  className?: string // its size and background
}

const WIDTH = 320
const HEIGHT = 120

// A route's shape as a line, with no map around it: blue for a run, violet for a hike, with a dot
// where it starts. Light and quick, and it shows where you went only as a shape.
export default function RouteOutline({ points, type, label, className = '' }: Props) {
  const path = outlinePath(points, WIDTH, HEIGHT, 10)
  const start = path.match(/^M([\d.]+) ([\d.]+)/)
  const colour = type === 'hike' ? 'text-violet-700 dark:text-violet-400' : 'text-sky-700 dark:text-sky-400'
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMid meet" className={`${colour} ${className}`}>
      <path d={path} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {start && <circle cx={start[1]} cy={start[2]} r="4.5" fill="currentColor" />}
    </svg>
  )
}
