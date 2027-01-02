import { useIsDark } from '../../hooks/useIsDark'
import { pictureUrl } from '../../lib/island/map'
import type { PendingExercise, PendingSession } from '../../lib/pendingSession'
import type { SceneMove } from '../../lib/pip/sceneMoves'
import { stoneLights } from '../../lib/yard'
import ScenePip from '../scene/ScenePip'

type Props = {
  move: SceneMove
  mode: PendingSession['mode']
  exercise: PendingExercise | undefined
  cheer?: boolean // a set was just ticked off
}

// Pip in the yard, doing the exercise you're on, and the stone that lights up a bar for every set you finish. The board
// says the same in words, so screen readers skip the stone.
export default function YardStage({ move, mode, exercise, cheer }: Props) {
  const night = useIsDark()
  const stone = exercise && stoneLights(mode, exercise)
  return (
    <>
      <div className="yard-stage" data-bench={move === 'press' || undefined}>
        {move === 'press' && <img src={pictureUrl('yard-bench', night)} alt="" draggable={false} decoding="async" />}
        <ScenePip key={move} move={move} cheer={cheer} className="yard-pip" />
      </div>
      {stone && stone.total > 0 && (
        <div aria-hidden="true" className="yard-stone">
          <b>
            {stone.done}/{stone.total}
          </b>
          {stone.lights.map((lit, index) => (
            <i key={`${exercise.exerciseId}-${stone.first + index}`} data-lit={lit || undefined} />
          ))}
        </div>
      )}
    </>
  )
}
