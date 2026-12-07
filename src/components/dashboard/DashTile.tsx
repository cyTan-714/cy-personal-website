import type { ReactNode } from 'react'
import SectionHeading from '../SectionHeading'
import { tile } from '../layoutStyles'

type Props = {
  title: string
  aside?: ReactNode // something small on the right of the title, like the date range
  className?: string // where it sits in its row, from the dashboard
  compact?: boolean // half a phone's width: less padding below sm, so the content fits
  children: ReactNode
}

// A dashboard tile: a small heading with something beside it, then the content. The tile is a
// column, so content can push itself to the bottom with mt-auto when tiles in a row line up.
export default function DashTile({ title, aside, className = '', compact = false, children }: Props) {
  return (
    <section className={`${tile} flex min-w-0 flex-col ${compact ? 'p-4 sm:p-6' : 'p-6'} ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <SectionHeading>{title}</SectionHeading>
        {aside}
      </div>
      <div className={`flex flex-1 flex-col ${compact ? 'mt-3 sm:mt-4' : 'mt-4'}`}>{children}</div>
    </section>
  )
}
