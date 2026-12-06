import type { PointerEvent } from 'react'

type Props = {
  disabled?: boolean
  onPointerDown: (event: PointerEvent<HTMLElement>) => void
  onPointerMove: (event: PointerEvent<HTMLElement>) => void
  onPointerUp: (event: PointerEvent<HTMLElement>) => void
  onPointerCancel: (event: PointerEvent<HTMLElement>) => void
}

// The six dots you hold to drag an item into a new place (see useDragReorder). It's for pointers
// only, so screen readers skip it: the up and down buttons beside it do the same job for them.
// touch-none stops a finger on it from scrolling the page instead of dragging.
export default function DragGrip({ disabled, ...handlers }: Props) {
  return (
    <span
      aria-hidden="true"
      {...handlers}
      className={`flex size-11 shrink-0 touch-none items-center justify-center rounded-xl text-slate-400 select-none dark:text-slate-500 ${
        disabled ? 'opacity-40' : 'cursor-grab hover:bg-slate-100 hover:text-slate-600 active:cursor-grabbing dark:hover:bg-slate-800 dark:hover:text-slate-300'
      }`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <circle cx="9" cy="6" r="1.6" />
        <circle cx="15" cy="6" r="1.6" />
        <circle cx="9" cy="12" r="1.6" />
        <circle cx="15" cy="12" r="1.6" />
        <circle cx="9" cy="18" r="1.6" />
        <circle cx="15" cy="18" r="1.6" />
      </svg>
    </span>
  )
}
