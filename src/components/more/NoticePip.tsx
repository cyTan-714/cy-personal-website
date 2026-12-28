import { useRef } from 'react'
import { useInView } from '../../hooks/useInView'
import GardenPip from '../island/GardenPip'

// Pip on the grass in front of More's notice board. Waves when you come by, and when you tap.
export default function NoticePip() {
  const box = useRef<HTMLDivElement>(null)
  const { visible } = useInView(box)
  return (
    <div ref={box} className="notice-pip">
      <GardenPip visible={visible} className="block size-full cursor-pointer" />
    </div>
  )
}
