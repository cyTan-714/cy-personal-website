import type { ReactNode } from 'react'
import { useIsDark } from '../../hooks/useIsDark'
import { BASE_BOX, boxStyle, PAINTING, PLACE_ON_MAP, pictureUrl, STANDS, STILL_PIP } from '../../lib/island/map'

type Props = {
  close?: boolean // Pip's Home, as phones show it, instead of the whole island
  className?: string // the frame's size
  children?: ReactNode // on top of it, like what Pip says
}

// The island as a still picture (Part 140), for the pop-ups that tell about it: the small one everybody starts with,
// and Pip on the path. Home shows the same painting, so it's there already. Screen readers skip it: the words
// beside it say the same.
export default function IslandStill({ close = false, className = '', children }: Props) {
  const night = useIsDark()
  const { at, width } = PLACE_ON_MAP.home.see
  // Up close the painting is wider than its frame, with the middle of Pip's Home in the middle of it
  const ground = close
    ? { width: `${(PAINTING.width / width) * 100}%`, left: `${50 - (at[0] / width) * 100}%`, top: '50%', translate: `0 ${(-at[1] / PAINTING.height) * 100}%` }
    : { width: '100%' }
  // Bigger than on Home itself, or you'd hardly see Pip here
  const size = close ? 118 : 170
  const [x, y] = STANDS.home
  return (
    <div aria-hidden="true" className={`relative overflow-hidden ${className}`}>
      <div className="absolute" style={{ ...ground, aspectRatio: PAINTING.width / PAINTING.height }}>
        <img src={pictureUrl('base', night)} alt="" draggable={false} className="absolute" style={boxStyle(BASE_BOX)} />
        <img src={STILL_PIP} alt="" draggable={false} className="absolute" style={boxStyle([x - size / 2, y - size * 0.87, size, size])} />
      </div>
      {children}
    </div>
  )
}
