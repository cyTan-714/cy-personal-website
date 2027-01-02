import { useIsDark } from '../../hooks/useIsDark'
import type { Sport } from '../../lib/activities'
import { pictureUrl } from '../../lib/island/map'
import type { SceneMove } from '../../lib/pip/sceneMoves'
import ScenePip from '../scene/ScenePip'

// What stands in the park for each sport: a big thing on the grass, a small one on the scoreboard's edge, and what Pip does
const STAGE: Record<Sport, { big: string; small: string; move: SceneMove }> = {
  badminton: { big: 'net', small: 'shuttle', move: 'play' },
  swimming: { big: 'pool', small: 'goggles', move: 'stroke' },
  muayThai: { big: 'bag', small: 'gloves', move: 'box' },
  cycling: { big: 'bike', small: 'helmet', move: 'ride' },
  yoga: { big: 'mats', small: 'lotus', move: 'balance' },
  other: { big: 'balls', small: 'star', move: 'hop' },
}

// The sport's things around the scoreboard, and Pip on top of it, busy with the same sport. The bike isn't beside the board but
// on it, with Pip riding. cheer: the board has a result.
export default function ParkStage({ sport, cheer }: { sport: Sport; cheer: boolean }) {
  const dark = useIsDark()
  const { big, small, move } = STAGE[sport]
  return (
    <div className="park-stage" data-sport={sport}>
      <img src={pictureUrl(`park-${big}`, dark)} alt="" draggable={false} className="park-big" />
      <img src={pictureUrl(`park-${small}`, dark)} alt="" draggable={false} className="park-small" />
      <ScenePip move={move} cheer={cheer} className="park-pip" />
    </div>
  )
}
