import type { CommunityIsland } from '../../lib/community'
import Isle from './Isle'

// Three made-up islands, the nearest one last so it lies in front of the others
const ISLANDS: { island: CommunityIsland; style: { left: string; top: string; width: string } }[] = [
  {
    island: { house: 'blueRoof', backLeft: 'pool', backRight: 'court', frontLeft: 'yogaGarden', frontRight: 'camp', spotLeft: 'flowers', spotRight: 'lamp', spotFront: null },
    style: { left: '9%', top: '0', width: '38%' },
  },
  {
    island: { house: 'logCabin', backLeft: 'camp', backRight: 'climbingWall', frontLeft: 'track', frontRight: 'punchBag', spotLeft: 'waterfall', spotRight: null, spotFront: 'flowers' },
    style: { left: '49%', top: '9%', width: '51%' },
  },
  {
    island: { house: 'orangeRoof', backLeft: 'gym', backRight: 'climbingWall', frontLeft: 'track', frontRight: 'pool', spotLeft: 'flowers', spotRight: 'lamp', spotFront: 'bicycle' },
    style: { left: '0', top: '35%', width: '60%' },
  },
]

// The neighbourhood as a still picture, for the pop-up that tells about it. Screen readers skip it: the words beside it
// say the same.
export default function NeighboursStill({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`relative ${className}`}>
      {ISLANDS.map(({ island, style }) => (
        <div key={island.house} className="absolute" style={style}>
          <Isle island={island} />
        </div>
      ))}
    </div>
  )
}
