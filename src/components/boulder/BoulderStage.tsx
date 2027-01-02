import type { CSSProperties } from 'react'
import { rockHolds } from '../../lib/boulder'
import { pictureUrl } from '../../lib/island/map'
import type { PendingClimb } from '../../lib/pendingSession'
import ScenePip from '../scene/ScenePip'

type Props = {
  climbs: PendingClimb[] // in the order you logged them
  cheer: boolean // you just sent something
}

// The boulder by the sea: every problem you log puts a hold on it in the colour you climbed, and Pip climbs up to the
// newest one. Before the first one Pip sits on the mat with the shoes. The tags say the same in words, so screen readers
// skip the holds.
export default function BoulderStage({ climbs, cheer }: Props) {
  const holds = rockHolds(climbs)
  const top = holds.at(-1)
  const move = top ? 'climb' : 'shoes'
  return (
    <div className="boulder-stage">
      <ul aria-hidden="true">
        {holds.map(({ id, spot, shape, paint, flash }) => (
          <li key={id} data-spot={spot} data-flash={flash || undefined}>
            <i style={{ '--hold': `url('${pictureUrl(`boulder-hold-${shape}`, false)}')`, '--paint': paint } as CSSProperties} />
          </li>
        ))}
      </ul>
      <div data-spot={top?.spot ?? 'mat'}>
        <ScenePip key={move} move={move} cheer={cheer} className="boulder-pip" />
      </div>
    </div>
  )
}
