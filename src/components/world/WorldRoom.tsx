import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import type { ParseKeys } from 'i18next'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { PingState } from '../../hooks/useApiPing'
import { useIsDark } from '../../hooks/useIsDark'
import { guidePose, headingBeside, headingFor, turnTowards, type Spot } from '../../lib/pip/guide'
import { createPace } from '../../lib/pip/pace'
import type { Pip3d } from '../../lib/pip/pip3d'
import Dialog from '../Dialog'
import PinIcon from './PinIcon'

type Pin = Exclude<Spot, 'home'>

// Where Pip stands at each spot, in % of the room picture (1400 x 870), and which side it turns to
// when it gets there (1 is right). It points away from its speech bubble.
const SPOTS: Record<Spot, { at: [number, number]; side: 1 | -1 }> = {
  home: { at: [47, 63], side: 1 },
  projects: { at: [42, 57], side: -1 },
  tracker: { at: [56, 56], side: -1 },
  about: { at: [24, 67], side: -1 },
  resume: { at: [76, 68], side: 1 },
}

// The pins: the page each opens, where it sits (px on phones, nearer the middle so it fits), and the
// colours of its little picture
const PINS: { key: Pin; to: string; x: number; y: number; px?: number; tint: string; ink: string }[] = [
  { key: 'about', to: '/about', x: 13, y: 32, px: 12, tint: '#e5e1ff', ink: '#6d28d9' },
  { key: 'projects', to: '/projects', x: 30.5, y: 20, tint: '#ffe2cf', ink: '#c2410c' },
  { key: 'tracker', to: '/tracker', x: 56, y: 13, tint: '#d9f2e3', ink: '#15803d' },
  { key: 'resume', to: '/resume', x: 90, y: 35, px: 86, tint: '#fff1c2', ink: '#a16207' },
]

// What Pip says: translation keys, so a language switch changes the line too
type Line = { text: ParseKeys; small?: ParseKeys }
const HELLO: Line = { text: 'world.pipHello', small: 'world.pipHelloSmall' }

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
// Phones and tablets: a pin opens a sheet first instead of going straight to the page
const tapFirst = () => matchMedia('(width < 40rem), (pointer: coarse)').matches

type Props = {
  ping: PingState // the Live API ping on Home, shown on the room's monitor
}

// CY's World (Home, Part 112): the miniature room, day or night, with four pins and Pip as a guide.
// The room is a picture; the pins are ordinary links on top of it, so they work with a keyboard and a
// screen reader. Pip is drawn in 3D (lib/pip/pip3d) once per screen frame, straight into a canvas
// through refs, without React rendering anything: like a little game inside the page. A still picture
// of Pip stands there until the 3D is ready, and stays for browsers that can't draw it.
export default function WorldRoom({ ping }: Props) {
  const { t } = useTranslation()
  const dark = useIsDark()
  const [spot, setSpot] = useState<Spot>('home')
  const [line, setLine] = useState<Line>(HELLO)
  const [sheet, setSheet] = useState<Pin | null>(null)
  const [toast, setToast] = useState(false)
  // The other theme's picture loads only after this one, so the first visit downloads one room
  const [both, setBoth] = useState(false)

  const roomRef = useRef<HTMLDivElement>(null)
  const pipRef = useRef<HTMLButtonElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const bubbleRef = useRef<HTMLDivElement>(null)
  const leaveTimer = useRef(0)
  // What the drawing loop needs to know, kept in a ref so the loop runs on without restarting
  const live = useRef({ spot: 'home' as Spot, dark, hopAt: 0, lastMove: 0 })

  useEffect(() => {
    live.current.spot = spot
    live.current.dark = dark
    live.current.lastMove = performance.now()
  }, [spot, dark])

  // A ping from the Live API card: Pip walks to the desk and the monitor shows the answer. React's
  // "adjust state when a prop changes" pattern: compare with the last status seen, during render.
  const [seenPing, setSeenPing] = useState(ping.status)
  if (ping.status !== seenPing) {
    setSeenPing(ping.status)
    if (ping.status === 'loading') {
      setSpot('projects')
      setLine({ text: 'world.pipPinging' })
      setToast(true)
    } else if (ping.status === 'success' || ping.status === 'error') {
      setLine({ text: ping.status === 'success' ? 'world.pipPong' : 'world.pipNoPong' })
    }
  }
  // The answer stays on the monitor for a few seconds
  useEffect(() => {
    if (ping.status !== 'success' && ping.status !== 'error') return
    const timer = setTimeout(() => setToast(false), 4000)
    return () => clearTimeout(timer)
  }, [ping])

  // The theme switch: the lamps come on, and Pip says so
  const [seenDark, setSeenDark] = useState(dark)
  if (dark !== seenDark) {
    setSeenDark(dark)
    setLine({ text: dark ? 'world.pipNight' : 'world.pipDay' })
  }

  // If the picture came from the cache before React could listen for its load, fetch the other one soon anyway
  useEffect(() => {
    const timer = setTimeout(() => setBoth(true), 3000)
    return () => clearTimeout(timer)
  }, [])

  // The drawing loop. Pip walks towards the current spot, then turns to face what it's showing.
  // Visitors who asked for less motion get Pip standing at each spot, drawn only when something changes.
  useEffect(() => {
    const reduced = reducedMotion()
    const greetAt = performance.now()
    let pos: [number, number] = [...SPOTS.home.at]
    let heading = headingBeside(SPOTS.home.side)
    let walking = false
    let last = greetAt
    let lastDrawn = 0
    let drawn = ''
    let frame = 0
    const pace = createPace()

    // The 3D code downloads after the page, so it never holds the page up
    let pip: Pip3d | null = null
    let gone = false
    import('../../lib/pip/pip3d')
      .then((module) => module.loadPip3d())
      .then((ready) => {
        if (!gone) pip = ready
      })
      .catch(() => {}) // the still picture stays

    // Nothing to draw while the room is scrolled out of sight
    let visible = true
    const watcher = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting))
    if (roomRef.current) watcher.observe(roomRef.current)

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min(now - last, 50)
      last = now
      const s = live.current
      const goal = SPOTS[s.spot]
      const dx = goal.at[0] - pos[0]
      const dy = goal.at[1] - pos[1]
      const d = Math.hypot(dx, dy)
      let facing = headingBeside(goal.side)
      if (!reduced && d > 0.4) {
        walking = true
        const step = Math.min(d, 0.028 * dt)
        pos = [pos[0] + (dx / d) * step, pos[1] + (dy / d) * step]
        // the room picture is 1400 x 870, so 1% down is shorter than 1% across
        facing = headingFor(dx, dy * (870 / 1400))
      } else {
        walking = false
        pos = [...goal.at]
      }
      heading = reduced ? facing : turnTowards(heading, facing, dt * 0.009)

      if (!visible || !canvasRef.current || !pipRef.current || !bubbleRef.current) return pace.pause()
      if (reduced) {
        const state = `${s.spot} ${s.dark} ${pip !== null} ${canvasRef.current.clientWidth}`
        if (state === drawn) return
        drawn = state
      }
      // fast screens (120 Hz and up) get every second or third frame: smooth enough, half the work
      if (now - lastDrawn < 12) return
      lastDrawn = now
      pace.frame(now)
      if (pip) {
        const canvas = canvasRef.current
        // drawn half as big again as it shows, which softens the edges between Pip's colours
        const sharpness = Math.min(devicePixelRatio, 2) * 1.5 * pace.quality()
        // in steps of 16, so the canvas isn't resized on every step Pip takes into the room
        const size = Math.max(16, Math.round((canvas.clientWidth * sharpness) / 16) * 16)
        if (canvas.width !== size) {
          canvas.width = size
          canvas.height = size
        }
        const pose = guidePose({
          now: reduced ? 1000 : now,
          heading,
          walking,
          spot: s.spot,
          greetAt: reduced ? 1e9 : greetAt,
          hopAt: reduced ? 0 : s.hopAt,
          idle: !reduced && now - s.lastMove > 10000,
          night: s.dark,
        })
        // the still picture steps aside once Pip is really drawn, and comes back if the drawing stops
        pipRef.current.toggleAttribute('data-ready', pip.draw(canvas, pose))
      }
      // further back in the room = a little smaller
      const scale = 0.82 + (pos[1] - 45) / 100
      pipRef.current.style.left = `${pos[0]}%`
      pipRef.current.style.top = `${pos[1]}%`
      pipRef.current.style.setProperty('--s', scale.toFixed(3))
      // on the right of the room the bubble goes on Pip's left, so it stays clear of the Resume pin
      const left = pos[0] > 62
      bubbleRef.current.toggleAttribute('data-left', left)
      bubbleRef.current.style.setProperty('--bx', `${pos[0] + (left ? -3 : 3)}%`)
      bubbleRef.current.style.setProperty('--by', `${pos[1] - 18.5 * scale}%`)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      gone = true
      cancelAnimationFrame(frame)
      watcher.disconnect()
    }
  }, [])

  function visit(key: Spot) {
    clearTimeout(leaveTimer.current)
    setSpot(key)
    setLine(key === 'home' ? { text: 'world.pipNext' } : { text: `world.${key}.say` })
  }

  // Hovering a pin (with a mouse) sends Pip there; leaving brings it back after a moment
  function hover(key: Pin) {
    if (matchMedia('(hover: hover)').matches) visit(key)
  }
  function leave() {
    clearTimeout(leaveTimer.current)
    leaveTimer.current = window.setTimeout(() => visit('home'), 900)
  }

  // On a computer a pin is a plain link. On a phone the first tap opens a sheet that says what's there.
  function open(event: MouseEvent, key: Pin) {
    if (!tapFirst()) return
    event.preventDefault()
    visit(key)
    setSheet(key)
  }

  function closeSheet() {
    setSheet(null)
    visit('home')
  }

  function hop() {
    live.current.hopAt = performance.now()
    setLine({ text: 'world.pipHi', small: 'world.pipHiSmall' })
  }

  const screen = !toast ? undefined : ping.status === 'success' ? 'ok' : ping.status === 'error' ? 'fail' : 'wait'
  const roomImage = (night: boolean) => {
    const name = `/images/world/room-${night ? 'night' : 'day'}`
    const showing = night === dark
    if (!showing && !both) return null
    return (
      <img
        src={`${name}.webp`}
        srcSet={`${name}-800.webp 800w, ${name}.webp 1400w`}
        sizes="(min-width: 1024px) 60vw, 100vw"
        width={1400}
        height={870}
        alt={showing ? t('world.roomLabel') : ''}
        data-night={night ? '' : undefined}
        fetchPriority={showing ? 'high' : 'low'}
        onLoad={showing ? () => setBoth(true) : undefined}
      />
    )
  }

  return (
    <div ref={roomRef} className="world-room">
      {roomImage(false)}
      {roomImage(true)}
      {/* the monitors' and the lamp's glow at night */}
      <div aria-hidden="true" className="world-glow" style={{ left: '20%', top: '22%', width: '14%', height: '14%', background: '#7cc0ff55' }} />
      <div aria-hidden="true" className="world-glow" style={{ left: '42%', top: '30%', width: '9%', height: '9%', background: '#ffb35c55' }} />

      {/* the API ping on the monitor */}
      <div aria-hidden="true" className="world-screen" data-state={screen} />
      <div aria-hidden="true" className="world-toast" data-show={screen ? '' : undefined} data-state={screen}>
        {screen === 'wait' && 'POST /api/pings …'}
        {screen === 'ok' && ping.status === 'success' && t('world.screenOk', { code: ping.code, seconds: ping.seconds })}
        {screen === 'fail' && t('world.screenFail')}
      </div>

      <button ref={pipRef} type="button" onClick={hop} aria-label={t('world.pipLabel')} className="world-pip group">
        <img src="/images/world/pip-still.webp" width={320} height={320} alt="" className="block w-full group-data-ready:invisible" />
        <canvas ref={canvasRef} aria-hidden="true" className="invisible absolute inset-0 size-full group-data-ready:visible" />
      </button>

      <nav aria-label={t('world.pins')} className="pointer-events-none absolute inset-0">
        {PINS.map((pin) => (
          <Link
            key={pin.key}
            to={pin.to}
            data-on={spot === pin.key ? '' : undefined}
            className="world-pin pointer-events-auto"
            style={{ '--x': `${pin.x}%`, '--y': `${pin.y}%`, '--px': pin.px ? `${pin.px}%` : undefined } as CSSProperties}
            onMouseEnter={() => hover(pin.key)}
            onMouseLeave={leave}
            onFocus={() => visit(pin.key)}
            onBlur={leave}
            onClick={(event) => open(event, pin.key)}
          >
            <span className="world-pin-icon" style={{ '--tint': pin.tint, '--tint-ink': pin.ink } as CSSProperties}>
              <PinIcon name={pin.key} />
            </span>
            {t(`nav.${pin.key}`)}
            {pin.key === 'projects' && <span aria-hidden="true" className="world-pin-dot" />}
            <span aria-hidden="true" className="world-peek">
              {t(`world.${pin.key}.peek`)}
            </span>
          </Link>
        ))}
      </nav>

      <div ref={bubbleRef} aria-hidden="true" className="world-bubble">
        {t(line.text)}
        {line.small && <small>{t(line.small)}</small>}
      </div>

      {sheet && (
        <Dialog title={t(`nav.${sheet}`)} sheet rise closeOnBackdrop onClose={closeSheet}>
          <p className="leading-relaxed">{t(`world.${sheet}.text`)}</p>
          <Link to={PINS.find((pin) => pin.key === sheet)?.to ?? '/'} className="world-btn-main mt-5 mb-2 w-full">
            {t('world.open', { page: t(`nav.${sheet}`) })} <span aria-hidden="true">→</span>
          </Link>
        </Dialog>
      )}
    </div>
  )
}
