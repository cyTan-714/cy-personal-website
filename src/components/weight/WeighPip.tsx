import { useRef } from 'react'
import { useInView } from '../../hooks/useInView'
import { place, type WeighScene } from '../../lib/weighScene'
import GardenPip from '../island/GardenPip'

// Pip on the deck beside the scale. Only waves: a weight is never good or bad news here.
export default function WeighPip({ scene }: { scene: WeighScene }) {
  const box = useRef<HTMLDivElement>(null)
  const { visible } = useInView(box)
  return (
    <div ref={box} style={place(scene.pip)}>
      <GardenPip visible={visible} className="block size-full cursor-pointer" />
    </div>
  )
}
