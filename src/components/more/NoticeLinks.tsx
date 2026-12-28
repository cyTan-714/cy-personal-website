import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router'

export type NoticeLink = {
  to?: string // a page, or
  onClick?: () => void // something on this page, like a sheet
  title: string
  text?: string // a line about it, on computers only: the titles say enough on a small board
  tone: string // its tile's colour
  icon: ReactNode // what's inside the svg
  badge?: string // a small label under the title, like "2 waiting"
}

// whole class names, because Tailwind only makes the ones it finds in the code
const looks = { tiles: 'notice-tiles', rows: 'notice-rows', small: 'notice-small' }

// Links on More's notice board, each with a clay tile in its colour: tiles stand in columns with the title
// under them, rows have it beside them, and small tiles are for the website's pages.
export default function NoticeLinks({ links, look }: { links: NoticeLink[]; look: keyof typeof looks }) {
  return (
    <ul className={`notice-links ${looks[look]}`}>
      {links.map((link) => (
        <li key={link.to ?? link.title}>
          <NoticeItem link={link} />
        </li>
      ))}
    </ul>
  )
}

function NoticeItem({ link }: { link: NoticeLink }) {
  const content = (
    <>
      <span aria-hidden="true" className="notice-tile" style={{ '--tone': link.tone } as CSSProperties}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          {link.icon}
        </svg>
      </span>
      <span className="notice-words">
        <b>{link.title}</b>
        {link.badge && <em>{link.badge}</em>}
        {link.text && <small>{link.text}</small>}
      </span>
    </>
  )
  if (link.onClick) {
    return (
      <button type="button" onClick={link.onClick}>
        {content}
      </button>
    )
  }
  return <Link to={link.to ?? '/dashboard'}>{content}</Link>
}
