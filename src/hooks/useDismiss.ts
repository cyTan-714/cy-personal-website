import { useEffect, useRef } from 'react'

// Closes something small that's open, like a bubble, on Escape or a tap anywhere else. Put the ref on the
// box around it and its button. The listeners only exist while it's open, and the cleanup removes them
// (like removeEventListener in plain JavaScript).
export function useDismiss<T extends HTMLElement>(open: boolean, close: () => void) {
  const box = useRef<T>(null)
  const latest = useRef(close)
  useEffect(() => {
    latest.current = close
  })

  useEffect(() => {
    if (!open) return
    function tapped(event: PointerEvent) {
      if (!box.current?.contains(event.target as Node)) latest.current()
    }
    function pressed(event: KeyboardEvent) {
      if (event.key === 'Escape') latest.current()
    }
    document.addEventListener('pointerdown', tapped)
    document.addEventListener('keydown', pressed)
    return () => {
      document.removeEventListener('pointerdown', tapped)
      document.removeEventListener('keydown', pressed)
    }
  }, [open])

  return box
}
