import { useEffect, useRef, type PointerEvent } from 'react'
import { RULER_KGS, RULER_PX_PER_KG, RULER_WIDTH, rulerKg, rulerOffset } from '../../lib/weightRuler'

type Props = {
  value: number | null // the weight in the middle, or null to leave the ruler where it is (say, a half-typed number)
  onPick: (kg: number) => void // you scrolled the ruler to a weight
}

// Where an empty ruler starts, so it opens somewhere useful instead of at 20 kg. It doesn't pick it.
const RESTING_KG = 65

// Once the scrolling has been still this long, the ruler lines up exactly on the nearest 0.1 kg
const SETTLE_MS = 120

// Ticks along the bottom, drawn with backgrounds rather than 2,800 elements: a long one every kilogram,
// a middle one every half and a short one every 0.1 kg (6 pixels)
const ticks = {
  backgroundImage: [1, 2, 3].map(() => 'linear-gradient(to right, currentColor 1px, transparent 1px)').join(', '),
  backgroundSize: `${RULER_PX_PER_KG}px 22px, ${RULER_PX_PER_KG / 2}px 14px, ${RULER_PX_PER_KG / 10}px 8px`,
  backgroundRepeat: 'repeat-x',
  backgroundPosition: '0 100%',
}

// A ruler you scroll sideways to set a body weight, with a line in the middle marking it. On a phone
// you swipe it; with a mouse you drag it. Screen readers skip it: the number field and its − and +
// buttons do the same job, and the ruler follows them when you use those.
export default function WeightRuler({ value, onPick }: Props) {
  const ruler = useRef<HTMLDivElement>(null)
  const ours = useRef(false) // the next scroll is the ruler moving itself, not you
  const picked = useRef<number | null>(null) // the last weight the ruler showed, picked or followed
  const settle = useRef(0)
  const dragging = useRef<{ x: number; left: number } | null>(null)
  const placed = useRef(false) // it has been scrolled to a weight at least once

  // A weight from elsewhere (typing, − or +) moves the ruler to it. One the ruler picked itself
  // doesn't, so moving it in the middle of a swipe can't stop the swipe.
  useEffect(() => {
    const element = ruler.current
    if (!element) return
    // No weight: it stays where it is, except the first time, when it opens at a resting place
    if (value === null && placed.current) return
    if (value !== null && value === picked.current) return
    placed.current = true
    const kg = value ?? RESTING_KG
    const left = rulerOffset(kg)
    if (Math.abs(element.scrollLeft - left) < 1) return
    picked.current = value
    ours.current = true
    element.scrollLeft = left
  }, [value])

  useEffect(() => () => clearTimeout(settle.current), [])

  function scrolled() {
    const element = ruler.current
    if (!element) return
    if (ours.current) {
      ours.current = false
    } else {
      const kg = rulerKg(element.scrollLeft)
      if (kg !== picked.current) {
        picked.current = kg
        onPick(kg)
      }
    }
    clearTimeout(settle.current)
    settle.current = window.setTimeout(() => {
      const left = rulerOffset(rulerKg(element.scrollLeft))
      if (Math.abs(element.scrollLeft - left) > 0.5) element.scrollTo({ left, behavior: 'smooth' })
    }, SETTLE_MS)
  }

  // A mouse can't swipe, so it drags the ruler instead. Touch and pens scroll it the usual way.
  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragging.current = { x: event.clientX, left: event.currentTarget.scrollLeft }
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!dragging.current) return
    event.currentTarget.scrollLeft = dragging.current.left - (event.clientX - dragging.current.x)
  }

  return (
    <div className="relative mt-3">
      <div
        ref={ruler}
        aria-hidden="true"
        onScroll={scrolled}
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={() => (dragging.current = null)}
        onPointerCancel={() => (dragging.current = null)}
        className="cursor-grab overflow-x-auto overscroll-x-contain text-slate-400 select-none [scrollbar-width:none] [mask-image:linear-gradient(to_right,transparent,black_18%,black_82%,transparent)] active:cursor-grabbing dark:text-slate-500 [&::-webkit-scrollbar]:hidden"
      >
        {/* Half the ruler's width of space at each end, so 20 kg and 300 kg can reach the middle */}
        <div className="w-max px-[50%]">
          <div className="relative h-14" style={{ width: RULER_WIDTH + 1, ...ticks }}>
            {RULER_KGS.map((kg) => (
              <span
                key={kg}
                className="absolute top-0 -translate-x-1/2 font-display text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400"
                style={{ left: (kg - RULER_KGS[0]) * RULER_PX_PER_KG }}
              >
                {kg}
              </span>
            ))}
          </div>
        </div>
      </div>
      {/* The line in the middle: the weight it points at is the one in the field above */}
      <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-1/2 h-9 w-0.5 -translate-x-1/2 rounded-full bg-accent-600 dark:bg-accent-400" />
    </div>
  )
}
