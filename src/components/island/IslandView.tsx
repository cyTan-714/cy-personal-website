import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsDark } from '../../hooks/useIsDark'
import type { IslandMoments } from '../../hooks/useIslandMoments'
import { glide, lookAt, lookAtFound, readRoom, toPainting, toWindow, type Camera, type Window } from '../../lib/island/camera'
import {
  behindClubhouse,
  boxStyle,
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
import { before, isBack, isFirst } from '../../lib/island/moments'
import { createWalker } from '../../lib/island/walk'
import { islanderPose, type IslanderDoing } from '../../lib/pip/islander'
import { createPace, fitCanvas } from '../../lib/pip/pace'
import type { Pip3d } from '../../lib/pip/pip3d'
import type { Dashboard, HiddenPlace, IslandPlace } from '../../lib/tracker'
import PlaceIcon from './PlaceIcon'

type Props = {
  dashboard: Dashboard
  place: IslandPlace // the place it shows up close, and where Pip is
  map: boolean // the whole island instead
  wide: boolean // tablets and computers (Part 138): the whole island is where you start, and Pip strolls over it
  moments: IslandMoments // what's waiting to be shown isn't on the island before its moment
  onPlace: (place: IslandPlace) => void
  onMap: (on: boolean) => void
  onSight: (inSight: boolean) => void // whether the island and all its pictures are there, and in view
  children?: ReactNode // the greeting and its buttons, at the top
}

// The island is laid out near its close-up size and only made bigger or smaller from there, so the browser
// can slide it around as one finished picture
const LAID_OUT = 0.9
const REDRAW = 300 // ms the browser gets to draw the island again, sharper
const PIP_BOX = 96 // the square Pip is drawn in, in px before it's scaled to the island
const WAVE = 3.2 // seconds
const SAYS = 3.6
const SWIPE = 42 // px; a shorter one slides back
const TAP = 8 // px; a finger that moved less than this tapped
const HELLOS = 3 // tracker.island.pip.tap has this many lines
const CHEER = 2600 // ms
const NEAR_PLACE = 260 // painting px around a place where the mouse means that place
const STROLL = { first: 5000, rest: 9000, laps: 18000 } // ms before Pip walks on, with the whole island in view
const SPARKS = Array.from({ length: 16 }, (_, i) => i)

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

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

// Where an arrow goes, written on it on computers. A narrower one has only room for the short name.
function LeadsTo({ place }: { place: IslandPlace }) {
  const { t } = useTranslation()
  return (
    <>
      <span className="island-short">{t(`tracker.island.short.${place}`)}</span>
      <span className="island-full">{t(`tracker.island.names.${place}`)}</span>
    </>
  )
}

// Pip's Training Island (Part 135): the painted island, seen from above. It shows one place up close; swipe
// or use the arrows for the next, or open the map for all of it. Pip walks there along the paths.
// Like CY's World's room, one drawing loop moves everything through refs, without React rendering: React
// only decides which place it is. The buttons are ordinary buttons on top, so they work with a keyboard
// and a screen reader.
// When something opened or grew (Part 137), the island first looks as it did before. Then the new picture pops
// up with sparkles, while Pip cheers and says what it is.
// Wider screens (Part 138) start with the whole island: click a place to fly there. The phone's map is a small
// version of the same thing.
export default function IslandView({ dashboard, place, map, wide, moments, onPlace, onMap, onSight, children }: Props) {
  const { t } = useTranslation()
  const { island } = dashboard // missing from an older API
  const { waiting, playing } = moments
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
  const wholeRef = useRef<HTMLButtonElement>(null)
  // Most of the island is on the screen, so you'd see something happen
  const [inView, setInView] = useState(false)

  const showing = playing?.showing ?? false
  const found = playing?.found ?? null
  const fresh = playing?.showing ? playing.unlocks : []
  const pictures = picturesOf(island, waiting, fresh)
  // Where the sparkles fly from: everything that appears, or Pip (null) when it's only a cheer
  const popping = pictures.filter((picture) => picture.state === 'new')
  const sparksAt: (IslandPicture | null)[] = !showing ? [] : popping.length > 0 ? popping : [null]

  // Before your first session Pip keeps telling you what the island is for, wherever that's Pip's Home (Part 140)
  const invite = isFirst(dashboard) && (map || place === 'home') ? t('tracker.island.pip.first') : null
  // The whole island has a name above and below Pip, so there the bubble stands beside Pip, who waits with it
  const beside = invite !== null && wide && map

  // What the drawing loop needs to know, kept in a ref so the loop runs on without restarting
  const live = useRef({ place, map, dark, found: null as HiddenPlace | null, sparksAt, strolls: false, beside: false, hello: 0, cheer: 0, finger: 0, holding: false })
  useEffect(() => {
    // Pip stays put while there's something to celebrate
    Object.assign(live.current, { place, map, dark, found, sparksAt, beside, strolls: wide && map && !playing && !beside })
  })
  useEffect(() => {
    if (showing) live.current.cheer = performance.now()
  }, [showing])
  const wideRef = useRef(wide)
  useEffect(() => {
    wideRef.current = wide
  }, [wide])
  // What a tap needs to know from the loop: where things are now
  const now = useRef({ camera: { x: 0, y: 0, scale: 1 } as Camera, window: { width: 0, height: 0, room: { top: 0, right: 0, bottom: 0, left: 0 } } as Window, pip: [0, 0] as Point })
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
  const line = playing?.showing ? playing.line : (says ?? invite)

  const tellSight = useEffectEvent(onSight)
  useEffect(() => tellSight(inSight), [inSight])

  function hello() {
    if (isFirst(dashboard)) return null // the invitation says it
    return t(isBack(dashboard) ? 'tracker.island.pip.back' : 'tracker.island.pip.hello')
  }

  function onReady(which: 'day' | 'night', names: string) {
    setLoaded((others) => ({ ...others, [which]: names }))
    if (live.current.hello) return
    // the first time: Pip says hello, and a moment later the other theme's pictures may download
    // unless a moment comes first
    live.current.hello = moments.expecting ? -Infinity : performance.now()
    if (!moments.expecting) setSays(hello())
    window.setTimeout(() => setBoth(true), 1500)
  }

  useEffect(() => {
    const jump = reducedMotion()
    const view = viewRef.current
    if (!view) return
    const size: Window = { width: view.clientWidth, height: view.clientHeight, room: readRoom(view) }
    let roomFor = live.current.map // the whole island has other buttons around it than a close-up
    const goal = () => {
      const { map, place, found } = live.current
      return found && !map ? lookAtFound(place, HIDDEN_BOX[found], size) : lookAt(map ? null : place, size)
    }
    const camera = goal()
    let at = live.current.place // where Pip is, or is going
    let walkOn = Infinity // when Pip strolls on to somewhere else
    const walker = createWalker(PLACE_ON_MAP[at].stand)
    const pace = createPace()
    let frame = 0
    let last = performance.now()
    let lastDrawn = 0
    let cheer = { asked: 0, from: -Infinity } // Pip cheers once it stands still
    let drawnFor = 0 // the biggest size the island was drawn for: bigger than that, it's a stretched and blurry picture
    let redrawing = 0 // when the browser was asked to draw it again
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
      size.room = readRoom(view)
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
      // data-map is on the page by now, so the padding is the new one
      if (roomFor !== s.map && view.hasAttribute('data-map') === s.map) {
        roomFor = s.map
        size.room = readRoom(view)
      }

      // letting go: the island keeps the spot the finger left it at, and glides on from there
      if (!s.holding && s.finger !== 0) {
        camera.x -= s.finger / camera.scale
        s.finger = 0
      }
      const gliding = glide(camera, goal(), seconds, jump)
      const seen: Camera = { ...camera, x: camera.x - s.finger / camera.scale }
      const float = s.map && !jump ? Math.sin(time / 900) * 4 : 0 // the whole island hovers a little
      const move = (element: HTMLElement | null, at: Point, scale: number) => {
        if (element) element.style.transform = `translate3d(${at[0].toFixed(2)}px, ${(at[1] + float).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`
      }
      move(islandRef.current, toWindow([0, 0], seen, size), seen.scale / LAID_OUT)
      move(frontRef.current, toWindow([FRONT_BOX[0], FRONT_BOX[1]], seen, size), seen.scale / LAID_OUT)
      // `will-change` makes the browser slide and stretch the picture it already has, which keeps the flight smooth.
      // When the island is bigger than it was ever drawn, letting go of it for a moment gets it drawn again: once
      // when the camera is nearly there, so nobody looks at a blurry place, and once at the exact size.
      const ground = islandRef.current
      const pixels = camera.scale * devicePixelRatio
      if (ground && redrawing && time - redrawing > REDRAW) {
        ground.style.willChange = ''
        redrawing = 0
      } else if (ground && !redrawing && pixels > drawnFor * (gliding ? 1.02 : 1.0005) && (!gliding || Math.abs(goal().scale / camera.scale - 1) < 0.005)) {
        ground.style.willChange = 'auto'
        drawnFor = pixels
        redrawing = time
      }
      PLACES.forEach((name, i) => {
        const pin = pinsRef.current?.children[i] as HTMLElement | undefined
        const [x, y] = toWindow(PLACE_ON_MAP[name].pin, seen, size)
        if (pin) pin.style.transform = `translate(${x.toFixed(1)}px, ${(y + float).toFixed(1)}px) translate(-50%, -50%)`
      })

      if (!s.strolls || jump) {
        // the whole island on a wider screen doesn't ask for a place: Pip stays where you last were
        if (!wideRef.current || !s.map) at = s.place
        walkOn = Infinity
      } else if (walkOn === Infinity) walkOn = time + STROLL.first
      else if (time > walkOn && walker.moving !== 'walk') {
        const others = PLACES.filter((name) => name !== at)
        at = others[Math.floor(Math.random() * others.length)]
        walkOn = time + (at === 'circuit' ? STROLL.laps : STROLL.rest)
      }
      walker.goTo(PLACE_ON_MAP[at].stand, jump)
      const hidden = behindClubhouse(walker.at)
      if (s.cheer > cheer.asked && walker.moving !== 'walk' && !hidden) cheer = { asked: s.cheer, from: time }
      const cheering = time - cheer.from < CHEER
      walker.step(seconds, jump, cheering)
      if (frontRef.current) frontRef.current.style.visibility = farSide(walker.at[1]) ? 'visible' : 'hidden'
      const [x, y] = toWindow(walker.at, seen, size)
      const wide = Math.max(86 * seen.scale, wideRef.current ? 60 : 50) // on the whole map Pip stays big enough to find
      move(pipRef.current, [x - wide / 2, y - wide * 0.87], wide / PIP_BOX)
      Object.assign(now.current, { camera: seen, window: size, pip: [x, y - wide * 0.45] })

      s.sparksAt.forEach((picture, i) => {
        const span = sparksRef.current?.children[i] as HTMLElement | undefined
        const [left, top] = picture ? toWindow([picture.box[0] + picture.box[2] / 2, picture.box[1] + picture.box[3] / 2], seen, size) : now.current.pip
        if (span) span.style.transform = `translate(${left.toFixed(1)}px, ${(top + float).toFixed(1)}px)`
      })

      const bubble = bubbleRef.current
      if (bubble) {
        const from = s.beside ? x + wide * 0.75 : x - bubble.offsetWidth / 2
        const left = Math.max(12, Math.min(size.width - bubble.offsetWidth - 12, from))
        const above = y - wide * 0.86 - bubble.offsetHeight
        // no room above Pip's head: below its feet
        const top = s.beside ? y - wide * 0.5 : above < 62 ? y + wide * 0.16 : above
        bubble.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`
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
        } else if (at === 'gym') doing = 'lift'
        else if (at !== 'home' && stood < WAVE) doing = 'wave'
      }
      if (jump) {
        const state = `${at} ${s.dark} ${doing}`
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
    if (event.button !== 0 || (event.target instanceof Element && event.target.closest('button'))) return
    press.current = { x: event.clientX, y: event.clientY, far: 0 }
  }

  function onMove(event: PointerEvent) {
    const from = press.current
    if (!from) {
      if (wide && event.pointerType === 'mouse') point(event)
      return
    }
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
    if (from.far < TAP) return playing ? moments.skip() : tap(event)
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
    const [nearest, far] = nearestTo(toPainting(at, camera, size))
    // a wider screen has sky around the island
    if (map ? !wide || far < NEAR_PLACE : nearest !== place && far < 220) goTo(nearest)
  }

  function nearestTo([x, y]: Point): [IslandPlace, number] {
    const far = (name: IslandPlace) => Math.hypot(x - PLACE_ON_MAP[name].see.at[0], (y - PLACE_ON_MAP[name].see.at[1]) * 1.2)
    const nearest = PLACES.reduce((best, name) => (far(name) < far(best) ? name : best), place)
    return [nearest, far(nearest)]
  }

  // The place under the mouse on the whole island: its name lights up, and a click goes there
  function point(event: PointerEvent) {
    const view = viewRef.current
    if (!view) return
    const { left, top } = view.getBoundingClientRect()
    const { camera, window: size } = now.current
    const [nearest, far] = nearestTo(toPainting([event.clientX - left, event.clientY - top], camera, size))
    const under = map && far < NEAR_PLACE ? nearest : null
    view.toggleAttribute('data-pointing', under !== null)
    PLACES.forEach((name, i) => pinsRef.current?.children[i].toggleAttribute('data-near', name === under))
  }

  // ----- Keys, on wider screens -----
  // The arrows go from place to place, and Escape goes back to the whole island. Not while a pop-up is open,
  // or while you're typing or choosing something.
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (map || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || document.querySelector('dialog[open]')) return
    if (event.target instanceof Element && event.target.closest('input, textarea, select, [role="listbox"], [role="menu"]')) return
    if (event.key === 'ArrowRight') next(1)
    else if (event.key === 'ArrowLeft') next(-1)
    else if (event.key === 'Escape') showAll()
    else return
    event.preventDefault()
  })
  useEffect(() => {
    if (!wide) return
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [wide])

  // The buttons of the whole island and of a close-up take turns, so the focus moves along with them
  const refocus = useRef(false)
  function choose(name: IslandPlace) {
    refocus.current = wide
    goTo(name)
  }
  function showAll() {
    refocus.current = true
    onMap(true)
  }
  const focusOn = useEffectEvent(() => {
    if (!refocus.current) return
    refocus.current = false
    const button = map ? pinsRef.current?.children[PLACES.indexOf(place)] : wholeRef.current
    if (button instanceof HTMLElement) button.focus({ preventScroll: true })
  })
  useEffect(() => focusOn(), [map])

  const arrow = (step: 1 | -1) => PLACES[(PLACES.indexOf(place) + step + PLACES.length) % PLACES.length]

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
          <button key={name} type="button" onClick={() => choose(name)} aria-label={t(`tracker.island.names.${name}`)} className="island-chip island-pin">
            <span style={{ background: PLACE_ON_MAP[name].colour }}>
              <PlaceIcon place={name} />
            </span>
            <span className="island-short">{t(`tracker.island.short.${name}`)}</span>
            {wide && (
              <span className="island-full">
                {t(`tracker.island.names.${name}`)}
                {island && <small>{t('tracker.island.sessions', { count: island.places.find((one) => one.place === name)?.sessions ?? 0 })}</small>}
              </span>
            )}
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

      <div ref={bubbleRef} aria-hidden="true" className="island-chip island-bubble" data-on={line && ready && (!map || wide || playing) ? '' : undefined}>
        {line}
      </div>
      {/* the bubble itself is only a picture of what Pip says */}
      <p role="status" className="sr-only">
        {playing?.showing ? playing.line : ''}
      </p>

      <div className="island-top">
        {children}
        {wide ? (
          <button ref={wholeRef} type="button" onClick={showAll} className="island-chip island-map">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
            {t('tracker.island.whole')}
          </button>
        ) : (
          <button type="button" aria-pressed={map} onClick={() => onMap(!map)} className="island-chip island-map">
            {t('tracker.island.map')}
          </button>
        )}
      </div>

      <div className="island-places">
        <button type="button" onClick={() => next(-1)} aria-label={wide ? t('tracker.island.previousTo', { place: t(`tracker.island.names.${arrow(-1)}`) }) : t('tracker.island.previous')} className="island-chip island-arrow">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
          {wide && <LeadsTo place={arrow(-1)} />}
        </button>
        <div className="island-chip island-name">
          <h2 aria-live="polite">{t(`tracker.island.names.${place}`)}</h2>
          <span aria-hidden="true">
            {PLACES.map((name) => (
              <i key={name} data-on={name === place ? '' : undefined} />
            ))}
          </span>
        </div>
        <button type="button" onClick={() => next(1)} aria-label={wide ? t('tracker.island.nextTo', { place: t(`tracker.island.names.${arrow(1)}`) }) : t('tracker.island.next')} className="island-chip island-arrow">
          {wide && <LeadsTo place={arrow(1)} />}
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>
    </section>
  )
}
