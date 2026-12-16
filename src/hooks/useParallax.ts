import { useEffect, type RefObject } from 'react'

// Moves an element down a little as the page scrolls, so it drifts slower than the page around it
// (Home's gym scene on wide screens, Part 97). Only from the given width up, and never for people who
// asked their system for less motion. One frame's work per scroll at most (requestAnimationFrame).
export function useParallax(ref: RefObject<HTMLElement | null>, speed = 0.65, minWidth = '80rem') {
  useEffect(() => {
    const wide = window.matchMedia(`(min-width: ${minWidth})`)
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0

    function place() {
      frame = 0
      const element = ref.current
      if (!element) return
      element.style.transform = wide.matches && !calm.matches ? `translateY(${Math.round(window.scrollY * speed)}px)` : ''
    }
    function onScroll() {
      if (!frame) frame = requestAnimationFrame(place)
    }

    place()
    window.addEventListener('scroll', onScroll, { passive: true })
    wide.addEventListener('change', place)
    calm.addEventListener('change', place)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      wide.removeEventListener('change', place)
      calm.removeEventListener('change', place)
    }
  }, [ref, speed, minWidth])
}
