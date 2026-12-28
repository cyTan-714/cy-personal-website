type Props = {
  bend?: number // where the path is halfway down its row: a stop's middle, in pixels from the left
  from?: number // it starts this far down the row (in percent), under Pip's feet
  to?: number // and ends this far down, after the last stop
}

// Where the path crosses from one row to the next, in the middle between the stops
export const TRAIL_X = 40

// One row's piece of the sandy path. Every piece starts and ends at the same place, going straight down, so they
// join into one path however tall the rows are. The drawing stretches with its row, but the lines keep their width.
export default function TrailPath({ bend = TRAIL_X, from = 0, to = 100 }: Props) {
  const path =
    from > 0 || to < 100
      ? `M${TRAIL_X} ${from} V${to}`
      : `M${TRAIL_X} 0 C${TRAIL_X} 25 ${bend} 25 ${bend} 50 S${TRAIL_X} 75 ${TRAIL_X} 100`
  return (
    <svg aria-hidden="true" viewBox="0 0 80 100" preserveAspectRatio="none" fill="none" strokeLinecap={to < 100 ? 'round' : 'butt'} data-end={to < 100 || undefined} className="trail-path">
      <path d={path} vectorEffect="non-scaling-stroke" />
      <path d={path} vectorEffect="non-scaling-stroke" />
      <path d={path} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
