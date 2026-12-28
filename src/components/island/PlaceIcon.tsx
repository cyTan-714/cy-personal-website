import { SPORT_ICONS } from '../../lib/sportIcons'
import type { IslandPlace } from '../../lib/tracker'
import LineIcon from '../tracker/LineIcon'
import TypeGlyph from '../tracker/TypeGlyph'

const HOUSE = 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6'

// A place's picture on the island's map: the same icons its sessions have in History, and a house for Pip's Home
export default function PlaceIcon({ place, size = 16 }: { place: IslandPlace; size?: number }) {
  if (place === 'home') return <LineIcon path={HOUSE} size={size} />
  if (place === 'bay') return <LineIcon path={SPORT_ICONS.swimming} size={size} />
  return <TypeGlyph type={place === 'gym' ? 'gym' : place === 'peaks' ? 'bouldering' : 'run'} size={size} />
}
