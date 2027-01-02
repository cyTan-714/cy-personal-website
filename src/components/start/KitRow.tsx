import type { ReactNode } from 'react'
import { Link } from 'react-router'

type Props = {
  picture?: ReactNode // at the start of the row
  title: string
  badge?: string
  line?: string
  extra?: string // a quieter line under it, cut off when it's long
  icon: 'play' | 'clock' | 'file' | 'hand' | 'plus' | 'pin' | 'more' // what a tap does
  main?: boolean // the one that's most likely what you want
  disabled?: boolean
  onClick?: () => void
  to?: string // a link instead of a button
  beside?: ReactNode // a button of its own, next to the row
}

const ICONS = {
  play: <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor" stroke="none" />,
  clock: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3 2" />,
  file: <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7ZM14 2v4a2 2 0 0 0 2 2h4M12 12v6M15 15l-3-3-3 3" />,
  hand: <path d="M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5ZM15 5l4 4" />,
  plus: <path d="M5 12h14M12 5v14" />,
  pin: <path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />,
  more: <path d="m9 18 6-6-6-6" />,
}

// A choice on the board of "What are we logging?" and in the pop-ups it opens: a clay tile, with what a tap does at the end of it
export default function KitRow({ picture, title, badge, line, extra, icon, main = false, disabled, onClick, to, beside }: Props) {
  const inside = (
    <>
      {picture}
      <span className="kit-words">
        <b>
          <span>{title}</span>
          {badge && <i>{badge}</i>}
        </b>
        {line && <small>{line}</small>}
        {extra && <small data-extra>{extra}</small>}
      </span>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {ICONS[icon]}
      </svg>
    </>
  )
  const look = { className: 'kit-row', 'data-main': main || undefined, 'data-more': icon === 'more' || undefined }
  return (
    <li>
      {to ? (
        <Link to={to} {...look}>
          {inside}
        </Link>
      ) : (
        <button type="button" disabled={disabled} onClick={onClick} {...look}>
          {inside}
        </button>
      )}
      {beside}
    </li>
  )
}
