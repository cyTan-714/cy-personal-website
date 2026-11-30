import type { ReactNode } from 'react'

type Props = {
  children: ReactNode
  variant?: 'default' | 'inverted'
}

// Full class names written out, so Tailwind can find them (same idea as TagList)
const variantClasses = {
  default: 'text-slate-500 dark:text-slate-400',
  // For the dark Contact tile on the homepage, which turns light in dark mode
  inverted: 'text-slate-400 dark:text-slate-500',
}

// The small uppercase heading used above sections and at the top of each tile
export default function SectionHeading({ children, variant = 'default' }: Props) {
  return (
    <h2 className={`font-sans text-xs font-semibold tracking-[0.08em] uppercase ${variantClasses[variant]}`}>
      {children}
    </h2>
  )
}
