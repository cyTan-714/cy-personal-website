import type { ReactNode } from 'react'
import SectionHeading from './SectionHeading'
import { tile } from './layoutStyles'

type Props = {
  title: string
  className?: string // extra classes from the parent, e.g. where it sits in a grid
  children: ReactNode
}

// A white tile with a small heading, then its content. It started life as
// DetailSection inside the project page; now three pages need it, so it lives here.
export default function TileSection({ title, className = '', children }: Props) {
  return (
    <section className={`${tile} p-6 ${className}`}>
      <SectionHeading>{title}</SectionHeading>
      <div className="mt-4">{children}</div>
    </section>
  )
}
