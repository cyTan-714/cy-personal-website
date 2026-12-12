import { outlinePath, piecesPath, type LatLon } from '../../lib/routeShape'

type Props = {
  // The whole route, [latitude, longitude, ...] in order: drawn with a dot where it starts
  points?: readonly LatLon[]
  // Or the pieces of it that others see (cut by privacy zones), with no start dot: the start may be hidden
  pieces?: readonly (readonly LatLon[])[]
  type: 'run' | 'hike'
  label?: string // what a screen reader hears, as the line itself can't be read. Leave it out for a
  // small picture beside text that already says what it is: it's hidden from screen readers then.
  width?: number // the drawing's own size; the line keeps its thickness relative to it
  height?: number
  strokeWidth?: number
  className?: string // its size and background
}

// A route's shape as a line, with no map around it: blue for a run, violet for a hike. Light and
// quick, and it shows where you went only as a shape. The run's page uses it when the map can't load,
// the feed and History draw the outline the API sends.
export default function RouteOutline({ points, pieces, type, label, width = 320, height = 120, strokeWidth = 3, className = '' }: Props) {
  const padding = Math.max(strokeWidth * 2, Math.min(width, height) / 12)
  const path = pieces ? piecesPath(pieces, width, height, padding) : outlinePath(points ?? [], width, height, padding)
  const start = pieces ? null : path.match(/^M([\d.]+) ([\d.]+)/)
  const colour = type === 'hike' ? 'text-violet-700 dark:text-violet-400' : 'text-sky-700 dark:text-sky-400'
  return (
    <svg
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid meet"
      className={`${colour} ${className}`}
    >
      <path d={path} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      {start && <circle cx={start[1]} cy={start[2]} r={strokeWidth * 1.5} fill="currentColor" />}
    </svg>
  )
}
