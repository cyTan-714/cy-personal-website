import { useId, type CSSProperties, type ReactNode } from 'react'

type Props = {
  title: string
  value: string // what it's set to now, so you rarely have to open the drawer to know
  tone: string // its tile's colour
  icon: string // the path of its tile's drawing
  open: boolean
  beside: boolean // the board is beside the chest (from 640px)
  onToggle: () => void
  children: ReactNode
}

// One drawer of the chest in Pip's workshop (Settings, Part 151). On phones it opens in place; from 640px up what's in it is
// on the board beside the chest. It's the same markup, and index.css (drawer*) decides where it goes.
// On the board every drawer's insides are there at once, on top of each other with only the open one visible, so the board
// is always as tall as the tallest and nothing changes size when you open another.
export default function SettingDrawer({ title, value, tone, icon, open, beside, onToggle, children }: Props) {
  const id = useId()
  return (
    <li className="wood-board drawer" data-open={open || undefined}>
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={(event) => {
            const front = event.currentTarget
            onToggle()
            // another drawer above may have closed, which moves this one
            requestAnimationFrame(() => front.scrollIntoView({ block: 'nearest' }))
          }}
          className="wood-board drawer-front"
        >
          <span aria-hidden="true" className="drawer-tile" style={{ '--tone': tone } as CSSProperties}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d={icon} />
            </svg>
          </span>
          <span className="drawer-words">
            <b>{title}</b>
            <small>{value}</small>
          </span>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="drawer-arrow">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </h2>
      <div id={id} hidden={!open && !beside} className="cream drawer-inside">
        {(open || beside) && (
          <>
            {/* the board's own heading; the drawer's button has said it already */}
            <p aria-hidden="true" className="drawer-title">
              {title}
            </p>
            {children}
          </>
        )}
      </div>
    </li>
  )
}
