import type { ActivityIcon } from '../../lib/activities'
import { ownPicture } from '../../lib/sportIcons'
import ScenePip from '../scene/ScenePip'

// Pip beside the chest, holding up one of its tiles. The tile is a picture of its own in front of Pip's flippers, so it can
// show any icon; a new key lets each new one pop up.
export default function ChestPip({ icon }: { icon: ActivityIcon }) {
  return (
    <div className="chest-pip">
      <ScenePip move="carry" className="chest-pip-body" />
      <span key={icon} aria-hidden="true" className="chest-tile">
        <img src={ownPicture(icon)} alt="" draggable={false} />
      </span>
    </div>
  )
}
