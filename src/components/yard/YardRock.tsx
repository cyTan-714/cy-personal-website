import type { ReactNode } from 'react'
import { useIsDark } from '../../hooks/useIsDark'
import { pictureUrl } from '../../lib/island/map'

// The wide rock in the yard: how far you are, the rest countdown, or when a session done earlier was
export default function YardRock({ rest = false, children }: { rest?: boolean; children: ReactNode }) {
  const night = useIsDark()
  return (
    <div className="yard-rock" data-rest={rest || undefined}>
      <img src={pictureUrl('yard-rock', night)} alt="" draggable={false} decoding="async" />
      {rest && <img src={pictureUrl('yard-glass', night)} alt="" draggable={false} className="yard-glass" />}
      {children}
    </div>
  )
}
