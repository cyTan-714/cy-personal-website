import { useRef } from 'react'
import { useInView } from '../../hooks/useInView'
import GardenPip from '../island/GardenPip'
import TrailPath from './TrailPath'

type Props = {
  id?: string
  title: string // the month, or how many sessions the search found
  note?: string // the smaller words after it
  start?: boolean // the first sign, with Pip where the path begins
}

// A wooden sign beside the path, with the month its stops are in
export default function TrailSign({ id, title, note, start = false }: Props) {
  const rowRef = useRef<HTMLDivElement>(null)
  const { visible } = useInView(rowRef)
  return (
    <div ref={rowRef} className="trail-row min-h-22">
      <TrailPath from={start ? 60 : 0} />
      {start && <GardenPip visible={visible} className="trail-pip" />}
      <h2 id={id} className="trail-sign sign-wood sign-frame">
        <b>{title}</b>
        {note && <span>{note}</span>}
      </h2>
    </div>
  )
}
