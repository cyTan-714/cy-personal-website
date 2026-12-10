import { useTranslation } from 'react-i18next'
import { elevationProfile } from '../../lib/routeShape'
import { formatDistance, formatMetres, type RoutePoint } from '../../lib/tracker'

type Props = {
  points: readonly RoutePoint[]
  type: 'run' | 'hike'
}

const WIDTH = 360
const HEIGHT = 96

// How high the route went along its length, drawn by us as an SVG (no chart package): shaded under
// the line, in the run's or hike's colour. Nothing shows for a route without heights.
export default function ElevationProfile({ points, type }: Props) {
  const { t } = useTranslation()
  const profile = elevationProfile(points, WIDTH, HEIGHT)
  if (!profile) return null
  const colours = type === 'hike' ? 'fill-violet-50 stroke-violet-700 dark:fill-violet-400/15 dark:stroke-violet-400' : 'fill-sky-50 stroke-sky-700 dark:fill-sky-400/15 dark:stroke-sky-400'
  const low = formatMetres(profile.lowM)
  const high = formatMetres(profile.highM)
  return (
    <section aria-labelledby="elevation-title" className="max-w-2xl">
      <h2 id="elevation-title" className="font-sans text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">
        {t('tracker.foot.route.elevation')}
      </h2>
      <div className="mt-3 rounded-2xl border border-slate-200 bg-white px-3 pt-3 pb-2 dark:border-slate-800 dark:bg-slate-900">
        <svg
          role="img"
          aria-label={t('tracker.foot.route.elevationLabel', { low, high })}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          className={`block h-24 w-full ${colours}`}
        >
          <path d={profile.area} stroke="none" />
          <path d={profile.line} fill="none" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <p aria-hidden="true" className="mt-1 flex justify-between gap-2 text-xs text-slate-500 tabular-nums dark:text-slate-400">
          <span>{formatDistance(0, 0)}</span>
          <span>{t('tracker.foot.route.elevationRange', { low, high })}</span>
          <span>{formatDistance(profile.distanceM)}</span>
        </p>
      </div>
    </section>
  )
}
