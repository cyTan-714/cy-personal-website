import type { ReactNode } from 'react'
import { Link } from 'react-router'

type Props = {
  backTo?: string // where the back arrow goes; or onBack, when going back has to do something first
  onBack?: () => void
  backLabel: string // read out for the back arrow, like "Back to Home. The session keeps running."
  title: string
  subtitle?: ReactNode // under the title, like the clock
  action?: ReactNode // on the right, like Finish. Without one, a space keeps the title in the middle.
}

// The bar at the top of the screens you log a session on: back, the title, and the main action.
// On a phone it's the top of the screen and stays there while you scroll (the site's menu hides
// itself on these screens); from 640px wide it's a card under the menu. The negative margins undo
// the page's own padding on phones, so the bar runs from edge to edge.
export default function LogHeader({ backTo, onBack, backLabel, title, subtitle, action }: Props) {
  const backClass =
    'inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
  const arrow = (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m15 18-6-6 6-6" />
    </svg>
  )

  return (
    <header className="phone-bar sticky top-0 z-30 -mx-4 -mt-6 flex items-center gap-2 border-b border-slate-200 bg-white px-3 pt-2 pb-1.5 sm:static sm:mx-0 sm:mt-0 sm:max-w-2xl sm:rounded-2xl sm:border sm:p-2 dark:border-slate-800 dark:bg-slate-900">
      {onBack ? (
        <button type="button" aria-label={backLabel} onClick={onBack} className={backClass}>
          {arrow}
        </button>
      ) : (
        <Link to={backTo ?? '/dashboard'} aria-label={backLabel} className={backClass}>
          {arrow}
        </Link>
      )}
      <div className="min-w-0 flex-1 text-center">
        <h1 className="truncate text-base leading-snug font-semibold text-slate-900 dark:text-white">{title}</h1>
        {subtitle && <p className="truncate text-xs text-slate-500 tabular-nums dark:text-slate-400">{subtitle}</p>}
      </div>
      {action ?? <span aria-hidden="true" className="w-11 shrink-0" />}
    </header>
  )
}
