import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { PendingFoot } from '../../lib/pendingSession'
import { outlinePath } from '../../lib/routeShape'
import ScenePip from '../scene/ScenePip'

type Props = {
  foot: PendingFoot
  type: 'run' | 'hike'
  children?: ReactNode // what's on the map while there's nothing to draw: the button that picks the file
}

// The map's free part, in the picture's own pixels. Pip stands in front of its lower left corner.
const WIDTH = 610
const HEIGHT = 350

// Pip's big paper map in the forest (Part 181): your own route drawn on it, or how far you went when you typed it in.
// Pip runs beside it for a run and reads a map for a hike.
export default function TrailMap({ foot, type, children }: Props) {
  const { t } = useTranslation()
  const path = foot.route ? outlinePath(foot.route, WIDTH, HEIGHT, 22) : ''
  const start = path.match(/^M([\d.]+) ([\d.]+)/)
  const move = type === 'hike' ? 'map' : 'run'
  return (
    <div className="foot-map cream">
      {path !== '' ? (
        // A new file is a new drawing, so the line runs over the map again
        <svg key={foot.fileName} role="img" aria-label={t('tracker.foot.outlineLabel')} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="foot-route">
          <path d={path} pathLength={1} />
          <path d={path} pathLength={1} />
          {start && <circle cx={start[1]} cy={start[2]} r={13} />}
        </svg>
      ) : foot.how === 'hand' ? (
        <div className="foot-far">
          <p>
            {foot.distance.trim() === '' ? '–' : foot.distance} <small>{t('tracker.foot.kmUnit')}</small>
          </p>
          <p>{t('tracker.foot.noRouteNote')}</p>
        </div>
      ) : (
        <div className="foot-pick">{children}</div>
      )}
      <ScenePip key={move} move={move} className="foot-pip" />
    </div>
  )
}
