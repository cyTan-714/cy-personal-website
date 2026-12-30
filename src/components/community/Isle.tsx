import type { ReactNode } from 'react'
import { useIsDark } from '../../hooks/useIsDark'
import { piecesOn, type CommunityIsland } from '../../lib/community'
import { pictureUrl } from '../../lib/island/map'

// One small island with what its member put on it, as wide as the box it's in. All islands share the same few pictures, so
// a hundred of them download no more than one. children: more things on it, like the flag. ground: what lies under the pieces.
export default function Isle({ island, ground, children }: { island: CommunityIsland; ground?: ReactNode; children?: ReactNode }) {
  const night = useIsDark()
  return (
    <span aria-hidden="true" className="isle">
      <img src={pictureUrl('isle-base', night)} alt="" draggable={false} decoding="async" />
      {ground}
      {piecesOn(island).map(({ plot, piece, style }) => (
        <img key={`${plot} ${piece}`} src={pictureUrl(`isle-${piece}`, night)} alt="" draggable={false} decoding="async" style={style} />
      ))}
      {children}
    </span>
  )
}
