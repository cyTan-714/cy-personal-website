import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { dropIndex, shiftOf } from '../lib/dragOrder'

type Drag = { from: number; to: number; dy: number; size: number }

// Where a drag started: the pointer and the page's (or the pop-up's) scroll then, and every item's middle, measured
// once so the arithmetic doesn't depend on items that are already moving
type Start = { pointerY: number; scrollY: number; centers: number[]; from: number; size: number }

// Near the top or bottom of the screen the page scrolls by itself, so a long list can be dragged past
// what's on screen. The closer to the edge, the faster.
const EDGE = 72

// What scrolls the list: the nearest box around it that does (a pop-up's middle), or null for the page itself
function scrollerOf(list: HTMLElement | null) {
  for (let box = list?.parentElement; box && box !== document.body; box = box.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(box).overflowY)) return box
  }
  return null
}

// Drag to reorder a list, with no library: press and hold an item's grip, move it, let go. Pointer
// events cover mouse, touch and pen alike. The list element gets `listRef`, each item `itemProps(i)`,
// each grip `gripProps(i)`. onMove gets the old and new place when you let go somewhere else.
// The up and down buttons stay beside it: they're how a keyboard or screen reader moves items.
export function useDragReorder(onMove: (from: number, to: number) => void, disabled = false) {
  const listRef = useRef<HTMLOListElement>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const start = useRef<Start | null>(null)
  const lastY = useRef(0) // where the pointer is, for scrolling near the edges
  const lastTo = useRef(0)
  const frame = useRef(0)
  const scroller = useRef<HTMLElement | null>(null)
  const scrolled = () => scroller.current?.scrollTop ?? window.scrollY

  // Stop scrolling if the page goes away mid-drag
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  function follow(clientY: number) {
    const s = start.current
    if (!s) return
    lastY.current = clientY
    // The page may have scrolled since the drag started, which moves the list under the pointer too
    const dy = clientY + scrolled() - (s.pointerY + s.scrollY)
    const to = dropIndex(s.centers, s.from, dy)
    lastTo.current = to
    setDrag({ from: s.from, to, dy, size: s.size })
  }

  function scrollNearEdges() {
    const y = lastY.current
    const box = scroller.current?.getBoundingClientRect()
    const top = (box?.top ?? 0) + EDGE
    const bottom = (box?.bottom ?? window.innerHeight) - EDGE
    const speed = y < top ? -(top - y) / 4 : y > bottom ? (y - bottom) / 4 : 0
    if (speed !== 0) {
      ;(scroller.current ?? window).scrollBy(0, speed)
      follow(y)
    }
    frame.current = requestAnimationFrame(scrollNearEdges)
  }

  function end(commit: boolean) {
    const s = start.current
    if (!s) return
    cancelAnimationFrame(frame.current)
    start.current = null
    setDrag(null)
    if (commit && lastTo.current !== s.from) onMove(s.from, lastTo.current)
  }

  function gripProps(index: number) {
    return {
      onPointerDown(event: ReactPointerEvent<HTMLElement>) {
        if (disabled || event.button !== 0 || !listRef.current) return
        scroller.current = scrollerOf(listRef.current)
        const items = [...listRef.current.querySelectorAll<HTMLElement>('[data-drag-index]')]
        const rects = items.map((item) => item.getBoundingClientRect())
        if (!rects[index]) return
        const gap = rects.length > 1 ? Math.max(0, rects[1].top - rects[0].bottom) : 0
        const size = rects[index].height + gap
        // The pointer stays with the grip even when it leaves it, until you let go
        event.currentTarget.setPointerCapture(event.pointerId)
        event.preventDefault() // no text selection while dragging
        start.current = {
          pointerY: event.clientY,
          scrollY: scrolled(),
          centers: rects.map((rect) => rect.top + rect.height / 2 + scrolled()),
          from: index,
          size,
        }
        lastY.current = event.clientY
        lastTo.current = index
        setDrag({ from: index, to: index, dy: 0, size })
        frame.current = requestAnimationFrame(scrollNearEdges)
      },
      onPointerMove(event: ReactPointerEvent<HTMLElement>) {
        if (start.current) follow(event.clientY)
      },
      onPointerUp() {
        end(true)
      },
      // The browser took the pointer away (a call came in, the page scrolled natively): nothing moves
      onPointerCancel() {
        end(false)
      },
    }
  }

  // The dragged item follows the pointer; the ones it passes step aside. It uses the CSS translate
  // property rather than transform, so it never clashes with the reveal animation (which uses transform).
  function itemProps(index: number) {
    if (!drag) return { 'data-drag-index': index }
    const y = index === drag.from ? drag.dy : shiftOf(index, drag.from, drag.to, drag.size)
    return { 'data-drag-index': index, style: { translate: `0 ${y}px` } }
  }

  return { listRef, drag, gripProps, itemProps }
}
