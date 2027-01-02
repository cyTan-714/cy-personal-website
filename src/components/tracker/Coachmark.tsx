import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsDark } from '../../hooks/useIsDark'
import { placePopup, popupWidth, RING_PAD, scrollFor, type Box, type Placement } from '../../lib/coachmark'

type Action = { label: string; onClick: () => void }

type Props = {
  target: string // the data-guide value of the item it points at
  kicker: string // "Step 1 of 4", or "One last tip"
  dots?: { at: number; of: number } // where you are in the steps, from 0
  title: string
  body: string
  note?: string // a quieter line under the body, like where the next step is
  primary: Action // Next, Got it, Set up privacy zones
  secondary?: Action // Back, Not now
  onSkip: () => void // Skip, and Esc
}

// The pop-up's wooden frame is this wide, and its arrow is a corner of wood just outside it
const FRAME = 9
const OUT = -FRAME - 7
const along = (arrow: number) => arrow - FRAME - 8

// Where the arrow is, for each side the pop-up can be on
function arrowStyle(place: Placement): CSSProperties | undefined {
  switch (place.side) {
    case 'below':
      return { top: OUT, left: along(place.arrow) }
    case 'above':
      return { bottom: OUT, left: along(place.arrow) }
    case 'right':
      return { left: OUT, top: along(place.arrow) }
    default:
      return undefined
  }
}

// One stop of a guide: the page dims, the item it's about gets a ring, and a pop-up beside or under it
// says what it's for, with Next (or the like), Back and Skip. Like Dialog it's the browser's own
// <dialog>, opened with showModal(): the page behind can't be tapped or tabbed to, and Esc skips. It
// opens only once the item is on the page, scrolls it into view with room for the pop-up, and follows
// it as the page scrolls or changes size. Give each stop its own key, so moving on starts afresh.
export default function Coachmark({ target, kicker, dots, title, body, note, primary, secondary, onSkip }: Props) {
  const { t } = useTranslation()
  const dark = useIsDark()
  const dialog = useRef<HTMLDialogElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const primaryButton = useRef<HTMLButtonElement>(null)
  const titleId = useId()
  const bodyId = useId()
  const noteId = useId()
  const [ring, setRing] = useState<Box | null>(null)
  const [place, setPlace] = useState<Placement | null>(null)
  const [width, setWidth] = useState(() => popupWidth(window.innerWidth))

  useEffect(() => {
    let frame = 0
    let tries = 0
    let item: HTMLElement | null = null
    let watcher: ResizeObserver | null = null
    const screen = () => ({ width: window.innerWidth, height: window.innerHeight })
    const size = () => ({ width: popupWidth(window.innerWidth), height: popup.current?.offsetHeight ?? 0 })

    // Where the ring and the pop-up go now, once per frame however many scroll events come
    const measure = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (!item) return
        const rect = item.getBoundingClientRect()
        const next = { left: rect.left - RING_PAD, top: rect.top - RING_PAD, width: rect.width + RING_PAD * 2, height: rect.height + RING_PAD * 2 }
        setRing(next)
        setWidth(popupWidth(window.innerWidth))
        setPlace(placePopup(next, size(), screen()))
      })
    }

    // The item may need a moment to appear (a page still drawing): look for it for about half a second
    const start = () => {
      item = document.querySelector<HTMLElement>(`[data-guide="${target}"]`)
      if (!item) {
        if (tries++ < 30) frame = requestAnimationFrame(start)
        return
      }
      const box = dialog.current
      if (box && !box.open) box.showModal()
      primaryButton.current?.focus()
      const rect = item.getBoundingClientRect()
      window.scrollBy({ top: scrollFor({ left: rect.left, top: rect.top, width: rect.width, height: rect.height }, size(), screen()), behavior: 'instant' })
      measure()
      watcher = new ResizeObserver(measure)
      watcher.observe(item)
      if (popup.current) watcher.observe(popup.current)
      window.addEventListener('scroll', measure, { capture: true, passive: true })
      window.addEventListener('resize', measure)
    }
    start()

    return () => {
      cancelAnimationFrame(frame)
      watcher?.disconnect()
      window.removeEventListener('scroll', measure, { capture: true })
      window.removeEventListener('resize', measure)
    }
  }, [target])

  const arrow = place ? arrowStyle(place) : undefined
  // The ring: an accent line, a soft halo, and a shadow wide enough to dim the whole screen around it
  const ringStyle: CSSProperties | undefined = ring
    ? {
        left: ring.left,
        top: ring.top,
        width: ring.width,
        height: ring.height,
        boxShadow: dark
          ? '0 0 0 2px var(--color-accent-400), 0 0 0 5px rgb(0 212 146 / 0.3), 0 0 0 200vmax rgb(0 0 0 / 0.66)'
          : '0 0 0 2px var(--color-accent-700), 0 0 0 5px rgb(255 255 255 / 0.9), 0 0 0 200vmax rgb(15 23 43 / 0.55)',
      }
    : undefined

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-describedby={note ? `${bodyId} ${noteId}` : bodyId}
      // After Esc the browser closes the dialog itself, then tells us here
      onClose={onSkip}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden border-0 bg-transparent p-0 backdrop:bg-transparent open:block"
    >
      {ringStyle && <div aria-hidden="true" className="pointer-events-none fixed rounded-[18px]" style={ringStyle} />}
      <div
        ref={popup}
        // Measured before it's placed, so it's see-through for that first frame (but can take focus)
        style={place ? { width, left: place.left, top: place.top } : { width, left: 0, top: 0, opacity: 0, pointerEvents: 'none' }}
        className="coach-board motion-safe:dialog-rise"
      >
        {arrow && <i aria-hidden="true" style={arrow} />}
        <div className="coach-top">
          <p>{kicker}</p>
          <button type="button" onClick={onSkip}>
            {t('tracker.foot.guide.skip')}
          </button>
        </div>
        <h2 id={titleId}>{title}</h2>
        <p id={bodyId}>{body}</p>
        {note && <small id={noteId}>{note}</small>}
        <div className="coach-go">
          <span aria-hidden="true">
            {dots &&
              Array.from({ length: dots.of }, (_, index) => (
                <i key={index} data-on={index === dots.at || undefined} />
              ))}
          </span>
          {secondary && (
            <button type="button" onClick={secondary.onClick} className="clay-button">
              {secondary.label}
            </button>
          )}
          <button ref={primaryButton} type="button" onClick={primary.onClick} className="clay-button clay-orange">
            {primary.label}
          </button>
        </div>
      </div>
    </dialog>
  )
}
