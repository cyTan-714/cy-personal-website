import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsDark } from '../../hooks/useIsDark'
import type { Playing } from '../../hooks/useIslandMoments'
import { glide, lookAt, lookAtFound, toPainting, toWindow, type Camera, type Window } from '../../lib/island/camera'
import {
  behindClubhouse,
  farSide,
  FRONT_BOX,
  HIDDEN_BOX,
  PAINTING,
  PLACE_ON_MAP,
  PLACES,
  picturesOf,
  pictureUrl,
  sizeOf,
  STILL_PIP,
  type IslandPicture,
  type Point,
} from '../../lib/island/map'
import { before } from '../../lib/island/moments'
import { createWalker } from '../../lib/island/walk'
import { islanderPose, type IslanderDoing } from '../../lib/pip/islander'
import { createPace, fitCanvas } from '../../lib/pip/pace'
import type { Pip3d } from '../../lib/pip/pip3d'
import type { HiddenPlace, Island, IslandPlace, IslandUnlock } from '../../lib/tracker'
import PlaceIcon from './PlaceIcon'

type Props = {
  island: Island | undefined // from the dashboard; missing from an older API
  place: IslandPlace // the place it shows up close, and where Pip is
  map: boolean // the whole island instead
  waiting: IslandUnlock[] // what opened but hasn't been shown yet: it isn't on the island before its moment
  playing: Playing | null // the moment that's on now (hooks/useIslandMoments)
  hello: string | null // what Pip says when the page opens; null when a moment comes first
  onPlace: (place: IslandPlace) => void
  onMap: (on: boolean) => void
  onSkip: () => void // a tap during a moment
  onSight: (inSight: boolean) => void // whether the island and all its pictures are there, and in view
  children: ReactNode // the greeting, at the top left
}

// The island is laid out near its close-up size and only made bigger or smaller from there, so the browser
// can slide it around as one finished picture
const LAID_OUT = 0.9
const PIP_BOX = 96 // the square Pip is drawn in, in px before it's scaled to the island
const WAVE = 3.2 // seconds
const SAYS = 3.6
const SWIPE = 42 // px; a shorter one slides back
const TAP = 8 // px; a finger that moved less than this tapped
const HELLOS = 3 // tracker.island.pip.tap has this many lines
const CHEER = 2600 // ms
const SPARKS = Array.from({ length: 16 }, (_, i) => i)

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Where a cut-out sits in the island, in % of the painting
const boxStyle = ([x, y, width, height]: IslandPicture['box']): CSSProperties => ({
  left: `${(x / PAINTING.width) * 100}%`,
  top: `${(y / PAINTING.height) * 100}%`,
  width: `${(width / PAINTING.width) * 100}%`,
  height: `${(height / PAINTING.height) * 100}%`,
})

const namesOf = (pictures: IslandPicture[]) => pictures.map(({ name }) => name).join()

// The island by day or by night: the base with the member's own places over it. It tells when every picture
// is there, so the island appears finished instead of piece by piece, and again when others joined them.
function Pictures({ night, showing, pictures, onReady }: { night: boolean; showing: boolean; pictures: IslandPicture[]; onReady: (names: string) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const tell = useEffectEvent(onReady)
  const names = namesOf(pictures)
  useEffect(() => {
    let gone = false
    const all = Array.from(ref.current?.querySelectorAll('img') ?? [], (image) => image.decode())
    // settled, not all: one picture that doesn't load shouldn't hide the rest
    Promise.allSettled(all).then(() => {
      if (!gone) tell(names)
    })
    return () => {
      gone = true
    }
  }, [names])

  return (
    <div ref={ref} className="island-pictures" data-night={night ? '' : undefined} data-showing={showing ? '' : undefined}>
      {pictures.map(({ name, box, state, turn = 0 }) => (
        <img key={name} src={pictureUrl(name, night)} alt="" draggable={false} data-state={state} style={{ ...boxStyle(box), '--turn': turn } as CSSProperties} />
      ))}
    </div>
  )
}

// Pip's Training Island (Part 135): the painted island, seen from above. It shows one place up close; swipe
// or use the arrows for the next, or open the map for all of it. Pip walks there along the paths.
// Like CY's World's room, one drawing loop moves everything through refs, without React rendering: React
// only decides which place it is. The buttons are ordinary buttons on top, so they work with a keyboard
// and a screen reader.
// When something opened or grew (Part 137), the island first looks as it did before. Then the new picture pops
// up with sparkles, while Pip cheers and says what it is.
export default function IslandView({ island, place, map, waiting, playing, hello, onPlace, onMap, onSkip, onSight, children }: Props) {
  const { t } = useTranslation()
  const dark = useIsDark()
  // The names of the pictures that are there, for each theme
  const [loaded, setLoaded] = useState({ day: '', night: '' })
  // The other theme's pictures load only after this one's, so a first visit downloads one island
  const [both, setBoth] = useState(false)
  const [says, setSays] = useState<string | null>(null)

  const viewRef = useRef<HTMLDivElement>(null)
  const islandRef = useRef<HTMLDivElement>(null)
  const frontRef = useRef<HTMLImageElement>(null)
  const pipRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const bubbleRef = useRef<HTMLDivElement>(null)
  const pinsRef = useRef<HTMLDivElement>(null)
  const sparksRef = useRef<HTMLDivElement>(null)
  // Most of the island is on the screen, so you'd see something happen
  const [inView, setInView] = useState(false)

  const showing = playing?.showing ?? false
  const found = playing?.found ?? null
  const fresh = playing?.showing ? playing.unlocks : []
  const pictures = picturesOf(island, waiting, fresh)
  // Where the sparkles fly from: everything that appears, or Pip (null) when it's only a cheer
  const popping = pictures.filter((picture) => picture.state === 'new')
  const sparksAt: (IslandPicture | null)[] = !showing ? [] : popping.length > 0 ? popping : [null]

  // What the drawing loop needs to know, kept in a ref so the loop runs on without restarting
  const live = useRef({ place, map, dark, found: null as HiddenPlace | null, sparksAt, hello: 0, cheer: 0, finger: 0, holding: false })
  useEffect(() => {
    Object.assign(live.current, { place, map, dark, found, sparksAt })
  })
  useEffect(() => {
    if (showing) live.current.cheer = performance.now()
  }, [showing])
  // What a tap needs to know from the loop: where things are now
  const now = useRef({ camera: { x: 0, y: 0, scale: 1 } as Camera, window: { width: 0, height: 0 } as Window, pip: [0, 0] as Point })
  const press = useRef<{ x: number; y: number; far: number } | null>(null)

  // Pip's line goes away by itself
  useEffect(() => {
    if (!says) return
    const timer = setTimeout(() => setSays(null), SAYS * 1000)
    return () => clearTimeout(timer)
  }, [says])

  const theme = dark ? 'night' : 'day'
  const other = dark ? 'day' : 'night'
  // Until this theme's pictures are there, the other's stay on
  const painted = loaded[theme] || !loaded[other] ? theme : other
  const ready = loaded.day !== '' || loaded.night !== ''
  const inSight = inView && loaded[theme] === namesOf(pictures)
  const line = playing?.showing ? playing.line : says

  const tellSight = useEffectEvent(onSight)
  useEffect(() => tellSight(inSight), [inSight])

  function onReady(which: 'day' | 'night', names: string) {
    setLoaded((others) => ({ ...others, [which]: names }))
    if (live.current.hello) return
    // the first time: Pip says hello, and a moment later the other theme's pictures may download
    live.current.hello = hello ? performance.now() : -Infinity
    setSays(hello)
    window.setTimeout(() => setBoth(true), 1500)
  }

  useEffect(() => {
    const jump = reducedMotion()
    const view = viewRef.current
    if (!view) return
    const size: Window = { width: view.clientWidth, height: view.clientHeight }
    const goal = () => {
      const { map, place, found } = live.current
      return found && !map ? lookAtFound(place, HIDDEN_BOX[found], size) : lookAt(map ? null : place, size)
    }
    const camera = goal()
    const walker = createWalker(PLACE_ON_MAP[live.current.place].stand)
    const pace = createPace()
    let frame = 0
    let last = performance.now()
    let lastDrawn = 0
    let cheer = { asked: 0, from: -Infinity } // Pip cheers once it stands still
    let stoodStill = '' // for less motion: what was drawn last, so it's only drawn again when that changes

    // The 3D code downloads after the page, so it never holds the page up
    let pip: Pip3d | null = null
    let gone = false
    import('../../lib/pip/pip3d')
      .then((module) => module.loadPip3d())
      .then((made) => {
        if (!gone) pip = made
      })
      .catch(() => {}) // the still picture stays

    // Nothing to draw while the island is scrolled out of sight
    let visible = true
    const watcher = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1]
        visible = entry.isIntersecting
        setInView(entry.intersectionRatio >= 0.6)
      },
      { threshold: [0, 0.6] },
    )
    watcher.observe(view)
    // A turned phone or a resized window: be at the right spot at once, without gliding
    const resized = new ResizeObserver(() => {
      size.width = view.clientWidth
      size.height = view.clientHeight
      Object.assign(camera, goal())
    })
    resized.observe(view)

    const tick = (time: number) => {
      frame = requestAnimationFrame(tick)
      const seconds = Math.min((time - last) / 1000, 0.05)
      last = time
      if (!visible) return pace.pause()
      pace.frame(time)
      const s = live.current

      // letting go: the island keeps the spot the finger left it at, and glides on from there
      if (!s.holding && s.finger !== 0) {
        camera.x -= s.finger / camera.scale
        s.finger = 0
      }
      glide(camera, goal(), seconds, jump)
      const seen: Camera = { ...camera, x: camera.x - s.finger / camera.scale }
      const float = s.map && !jump ? Math.sin(time / 900) * 4 : 0 // the whole island hovers a little
      const move = (element: HTMLElement | null, at: Point, scale: number) => {
        if (element) element.style.transform = `translate3d(${at[0].toFixed(2)}px, ${(at[1] + float).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`
      }
      move(islandRef.current, toWindow([0, 0], seen, size), seen.scale / LAID_OUT)
      move(frontRef.current, toWindow([FRONT_BOX[0], FRONT_BOX[1]], seen, size), seen.scale / LAID_OUT)
      PLACES.forEach((name, i) => {
        const pin = pinsRef.current?.children[i] as HTMLElement | undefined
        const [x, y] = toWindow(PLACE_ON_MAP[name].pin, seen, size)
        if (pin) pin.style.transform = `translate(${x.toFixed(1)}px, ${(y + float).toFixed(1)}px) translate(-50%, -50%)`
      })

      walker.goTo(PLACE_ON_MAP[s.place].stand, jump)
      const hidden = behindClubhouse(walker.at)
      if (s.cheer > cheer.asked && walker.moving !== 'walk' && !hidden) cheer = { asked: s.cheer, from: time }
      const cheering = time - cheer.from < CHEER
      walker.step(seconds, jump, cheering)
      if (frontRef.current) frontRef.current.style.visibility = farSide(walker.at[1]) ? 'visible' : 'hidden'
      const [x, y] = toWindow(walker.at, seen, size)
      const wide = Math.max(86 * seen.scale, 50) // on the whole map Pip stays big enough to find
      move(pipRef.current, [x - wide / 2, y - wide * 0.87], wide / PIP_BOX)
      Object.assign(now.current, { camera: seen, window: size, pip: [x, y - wide * 0.45] })

      s.sparksAt.forEach((picture, i) => {
        const span = sparksRef.current?.children[i] as HTMLElement | undefined
        const [left, top] = picture ? toWindow([picture.box[0] + picture.box[2] / 2, picture.box[1] + picture.box[3] / 2], seen, size) : now.current.pip
        if (span) span.style.transform = `translate(${left.toFixed(1)}px, ${(top + float).toFixed(1)}px)`
      })

      const bubble = bubbleRef.current
      if (bubble) {
        const left = Math.max(12, Math.min(size.width - bubble.offsetWidth - 12, x - bubble.offsetWidth / 2))
        const above = y - wide * 0.86 - bubble.offsetHeight
        // no room above Pip's head: below its feet
        bubble.style.transform = `translate(${left.toFixed(1)}px, ${(above < 62 ? y + wide * 0.16 : above).toFixed(1)}px)`
      }

      // about 30 pictures of Pip a second: as smooth as Pip needs, at half the work
      if (!pip || !canvasRef.current || !pipRef.current || time - lastDrawn < 30) return
      lastDrawn = time
      const stood = walker.clock - walker.arrivedAt
      const hello = s.hello ? (time - s.hello) / 1000 : Infinity
      let doing: IslanderDoing = walker.moving ?? 'stand'
      let since = stood
      if (cheering && doing !== 'walk') {
        doing = 'cheer'
        since = (time - cheer.from) / 1000
      } else if (doing === 'stand') {
        if (hello < WAVE) {
          doing = 'wave'
          since = hello
        } else if (s.place === 'gym') doing = 'lift'
        else if (s.place !== 'home' && stood < WAVE) doing = 'wave'
      }
      if (jump) {
        const state = `${s.place} ${s.dark} ${doing}`
        if (state === stoodStill) return
        stoodStill = state
        since = doing === 'cheer' ? 0 : 0.2 // both feet on the ground
      }
      fitCanvas(canvasRef.current, pace.quality())
      const pose = islanderPose({ clock: jump ? 1 : walker.clock, since, doing, heading: walker.heading, night: s.dark })
      // the still picture steps aside once Pip is really drawn, and comes back if the drawing stops
      pipRef.current.toggleAttribute('data-ready', pip.draw(canvasRef.current, pose))
    }
    frame = requestAnimationFrame(tick)
    return () => {
      gone = true
      cancelAnimationFrame(frame)
      watcher.disconnect()
      resized.disconnect()
    }
  }, [])

  // The loop hears it at once, before React has drawn anything, so Pip sets off with your finger, and a
  // quick second swipe counts on from the place you were going to
  function goTo(name: IslandPlace) {
    Object.assign(live.current, { place: name, map: false })
    onPlace(name)
  }

  function next(step: 1 | -1) {
    goTo(PLACES[(PLACES.indexOf(live.current.place) + step + PLACES.length) % PLACES.length])
  }

  // ----- Fingers -----
  // Sideways moves the island; up and down still scrolls the page (touch-action in island-view), and the
  // browser then cancels the press.
  function onDown(event: PointerEvent) {
    if (event.target instanceof Element && event.target.closest('button')) return
    press.current = { x: event.clientX, y: event.clientY, far: 0 }
  }

  function onMove(event: PointerEvent) {
    const from = press.current
    if (!from) return
    const across = event.clientX - from.x
    from.far = Math.max(from.far, Math.abs(across), Math.abs(event.clientY - from.y))
    if (map || from.far < TAP) return
    // held on to, so it also works when the finger leaves the island
    if (!live.current.holding) event.currentTarget.setPointerCapture(event.pointerId)
    live.current.holding = true
    live.current.finger = across
  }

  function onUp(event: PointerEvent) {
    const from = press.current
    onCancel()
    if (!from) return
    if (from.far < TAP) return playing ? onSkip() : tap(event)
    const across = event.clientX - from.x
    if (!map && Math.abs(across) > SWIPE) next(across < 0 ? 1 : -1)
  }

  function onCancel() {
    press.current = null
    live.current.holding = false
  }

  // Tapping Pip gets a hello. Tapping the map, or a neighbour at the edge of a close-up, goes there.
  function tap(event: PointerEvent) {
    const view = viewRef.current?.getBoundingClientRect()
    if (!view) return
    const { camera, window: size, pip } = now.current
    const at: Point = [event.clientX - view.left, event.clientY - view.top]
    if (Math.hypot(at[0] - pip[0], at[1] - pip[1]) < 44) {
      live.current.hello = event.timeStamp // the same clock as the drawing loop's
      const line = ((Math.floor(event.timeStamp / 1000) % HELLOS) + 1) as 1 | 2 | 3
      setSays(t(`tracker.island.pip.tap${line}`))
      return
    }
    const [x, y] = toPainting(at, camera, size)
    const far = (name: IslandPlace) => Math.hypot(x - PLACE_ON_MAP[name].see.at[0], (y - PLACE_ON_MAP[name].see.at[1]) * 1.2)
    const nearest = PLACES.reduce((best, name) => (far(name) < far(best) ? name : best), place)
    if (map || (nearest !== place && far(nearest) < 220)) goTo(nearest)
  }

  return (
    <section
      ref={viewRef}
      aria-label={t('tracker.island.label')}
      className="island-view"
      data-map={map ? '' : undefined}
      data-playing={playing ? '' : undefined}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onCancel}
    >
      <div aria-hidden="true" className="island-sky">
        <i />
        <i />
        <i />
      </div>

      <div aria-hidden="true" className="island-scene" data-ready={ready ? '' : undefined}>
        <div ref={islandRef} className="island-ground" style={{ width: PAINTING.width * LAID_OUT, height: PAINTING.height * LAID_OUT }}>
          {(!dark || both || loaded.day) && <Pictures night={false} showing={painted === 'day'} pictures={pictures} onReady={(names) => onReady('day', names)} />}
          {(dark || both || loaded.night) && <Pictures night showing={painted === 'night'} pictures={pictures} onReady={(names) => onReady('night', names)} />}
        </div>
        <div ref={pipRef} className="island-pip group" style={{ width: PIP_BOX, height: PIP_BOX }}>
          <img src={STILL_PIP} width={PIP_BOX} height={PIP_BOX} alt="" draggable={false} className="group-data-ready:invisible" />
          <canvas ref={canvasRef} className="invisible absolute inset-0 size-full group-data-ready:visible" />
        </div>
        <img
          ref={frontRef}
          src={pictureUrl(`front-${sizeOf(island && before(island, waiting), 'circuit')}`, painted === 'night')}
          alt=""
          draggable={false}
          className="island-front"
          style={{ width: FRONT_BOX[2] * LAID_OUT, height: FRONT_BOX[3] * LAID_OUT }}
        />
      </div>

      <div ref={pinsRef} className="island-pins">
        {PLACES.map((name) => (
          <button key={name} type="button" onClick={() => goTo(name)} aria-label={t(`tracker.island.names.${name}`)} className="island-chip island-pin">
            <span style={{ background: PLACE_ON_MAP[name].colour }}>
              <PlaceIcon place={name} />
            </span>
            {t(`tracker.island.short.${name}`)}
          </button>
        ))}
      </div>

      <div ref={sparksRef} aria-hidden="true" className="island-sparks">
        {sparksAt.map((picture) => (
          <span key={picture?.name ?? 'pip'} style={{ '--turn': picture?.turn ?? 0 } as CSSProperties}>
            {SPARKS.map((i) => (
              <i key={i} style={{ '--i': i } as CSSProperties} />
            ))}
          </span>
        ))}
      </div>

      <div ref={bubbleRef} aria-hidden="true" className="island-chip island-bubble" data-on={line && ready && (!map || playing) ? '' : undefined}>
        {line}
      </div>
      {/* the bubble itself is only a picture of what Pip says */}
      <p role="status" className="sr-only">
        {playing?.showing ? playing.line : ''}
      </p>

      <div className="island-top">
        {children}
        <button type="button" aria-pressed={map} onClick={() => onMap(!map)} className="island-chip island-map">
          {t('tracker.island.map')}
        </button>
      </div>

      <div className="island-places">
        <button type="button" onClick={() => next(-1)} aria-label={t('tracker.island.previous')} className="island-chip island-arrow">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <div className="island-chip island-name">
          <h2 aria-live="polite">{t(`tracker.island.names.${place}`)}</h2>
          <span aria-hidden="true">
            {PLACES.map((name) => (
              <i key={name} data-on={name === place ? '' : undefined} />
            ))}
          </span>
        </div>
        <button type="button" onClick={() => next(1)} aria-label={t('tracker.island.next')} className="island-chip island-arrow">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>
    </section>
  )
}
