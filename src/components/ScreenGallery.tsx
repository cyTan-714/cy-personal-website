import { useId, useRef, useState, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { Screenshot } from '../content/types'
import { coverflowStyle, loopOffset, wrapIndex } from '../lib/screenshots'
import DesktopFrame from './DesktopFrame'
import PhoneFrame from './PhoneFrame'

type Props = {
  title: string
  intro: string
  screens: Screenshot[]
}

// How far a finger or mouse has to move sideways (in px) to count as a swipe rather than a tap
const SWIPE = 40

// Phone screenshots (and the odd wider desktop one) in a loop, the active one in front and its neighbours turned away to each
// side in 3D ("coverflow"). Swipe, tap a side phone, use the arrows or the dots. Only the
// front phone is read out by screen readers; the caption under it changes with it (aria-live).
// Styled for CY's World (Part 116): a clay card, a warm glow, clay arrows and an orange current dot.
export default function ScreenGallery({ title, intro, screens }: Props) {
  const { t } = useTranslation()
  const titleId = useId()
  const [active, setActive] = useState(0)
  // Where a press started, and whether it turned into a swipe, so the click that follows a swipe
  // doesn't also pick the phone under the finger
  const pressX = useRef<number | null>(null)
  const swiped = useRef(false)

  const go = (step: number) => setActive((current) => wrapIndex(current, step, screens.length))
  const shown = screens[active]

  const onPointerDown = (event: PointerEvent) => {
    pressX.current = event.clientX
    swiped.current = false
  }
  const onPointerUp = (event: PointerEvent) => {
    if (pressX.current === null) return
    const moved = event.clientX - pressX.current
    pressX.current = null
    if (Math.abs(moved) >= SWIPE) {
      swiped.current = true
      go(moved < 0 ? 1 : -1)
    }
  }

  return (
    <section aria-labelledby={titleId} className="world-card relative overflow-hidden">
      {/* A soft accent glow behind the front phone */}
      <div aria-hidden="true" className="world-gallery-glow pointer-events-none absolute inset-x-0 top-1/3 bottom-0" />

      <div className="relative p-6 pb-0 sm:p-8 sm:pb-0">
        <h2 id={titleId} className="world-h3">
          {title}
        </h2>
        <p className="world-ink2 mt-2 max-w-xl leading-relaxed">{intro}</p>
      </div>

      {/* perspective gives the turned phones their depth. touch-pan-y: a vertical swipe still
          scrolls the page, while a sideways one is ours. */}
      <div
        role="group"
        aria-roledescription={t('projects.gallery.carousel')}
        aria-label={title}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (pressX.current = null)}
        className={`relative mt-6 h-[33rem] touch-pan-y select-none [perspective:1400px] sm:h-[38rem] ${shown.device === 'desktop' ? 'gallery-wide' : ''}`}
      >
        {screens.map((screen, index) => {
          const offset = loopOffset(index, active, screens.length)
          const front = offset === 0
          const desktop = screen.device === 'desktop'
          const Frame = desktop ? DesktopFrame : PhoneFrame
          return (
            <div
              key={screen.src}
              aria-hidden={!front}
              style={coverflowStyle(offset)}
              className={`absolute left-1/2 motion-safe:transition-[transform,opacity] motion-safe:duration-500 motion-safe:ease-out ${
                desktop ? 'top-[28%] -ml-[10.5rem] w-[21rem] sm:top-[22%] sm:-ml-[17rem] sm:w-[34rem]' : 'top-2 -ml-27 w-54 sm:-ml-31 sm:w-62'
              }`}
            >
              {front ? (
                <Frame screen={screen} className="motion-safe:animate-[float_6s_ease-in-out_infinite]" />
              ) : (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => !swiped.current && setActive(index)}
                  className="block w-full cursor-pointer"
                >
                  <Frame screen={screen} decorative />
                </button>
              )}
            </div>
          )
        })}
      </div>

      <div className="relative px-6 pb-6 sm:px-8 sm:pb-8">
        <div className="flex items-center justify-center sm:gap-1">
          <button type="button" onClick={() => go(-1)} aria-label={t('projects.gallery.previous')} className={arrowButton}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          {screens.map((screen, index) => (
            <button
              key={screen.src}
              type="button"
              onClick={() => setActive(index)}
              aria-label={t('projects.gallery.show', { title: screen.title })}
              aria-current={index === active ? 'true' : undefined}
              className="group/dot inline-flex h-11 w-6 items-center justify-center sm:w-11"
            >
              <span className={`world-gallery-dot ${index === active ? 'world-gallery-dot-on' : ''}`} />
            </button>
          ))}
          <button type="button" onClick={() => go(1)} aria-label={t('projects.gallery.next')} className={arrowButton}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        </div>

        <div aria-live="polite" className="mx-auto mt-3 max-w-md text-center">
          <p className="world-accent-text text-xs font-bold tracking-[0.08em] uppercase">
            {t('projects.gallery.position', { number: active + 1, total: screens.length })}
          </p>
          <h3 className="world-ink mt-1 font-world text-xl font-extrabold tracking-tight">{shown.title}</h3>
          <p className="world-ink2 mt-1 text-sm leading-relaxed">{shown.caption}</p>
        </div>
      </div>
    </section>
  )
}

// The round arrow buttons either side of the dots
const arrowButton = 'world-gallery-arrow shrink-0'
