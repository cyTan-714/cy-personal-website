import type { ReactNode } from 'react'

type Props = {
  children: ReactNode
}

// The small grey uppercase heading used above each section
export default function SectionHeading({ children }: Props) {
  return (
    <h2 className="font-sans text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">{children}</h2>
  )
}
