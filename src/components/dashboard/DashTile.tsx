import type { ReactNode } from 'react'
import SectionHeading from '../SectionHeading'
import { tile } from '../layoutStyles'

type Props = {
  title: string
  aside?: ReactNode // something small on the right of the title, like the date range
  className?: string // where it sits in its row, from the dashboard
  children: ReactNode
}

// A dashboard tile: a small heading with something beside it, then the content. The tile is a
// column, so content can push itself to the bottom with mt-auto when tiles in a row line up.
export default function DashTile({ title, aside, className = '', children }: Props) {
  return (
    <section className={`${tile} flex min-w-0 flex-col p-6 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <SectionHeading>{title}</SectionHeading>
        {aside}
      </div>
      <div className="mt-4 flex flex-1 flex-col">{children}</div>
    </section>
  )
}
