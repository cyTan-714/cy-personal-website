import type { ReactNode } from 'react'
import { Link } from 'react-router'

type Props = {
  to: string
  children: ReactNode // the page it goes back to, e.g. "Dashboard"
}

// The small "← Dashboard" link at the top of the private pages
export default function BackLink({ to, children }: Props) {
  return (
    <Link
      to={to}
      className="inline-block text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
    >
      <span aria-hidden="true">←</span> {children}
    </Link>
  )
}
